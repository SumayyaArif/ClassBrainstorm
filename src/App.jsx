import React, { useState, useEffect, useRef, useMemo } from "react";
import { Users, Shield, Bell, Megaphone, LogOut, CheckCircle2, X, Menu, Rocket, Sparkles } from "lucide-react";
import Login from "./auth/Login";
import { logoutFirebaseUser, subscribeAuthState } from "./auth/auth";
import { subscribeCollection, addItem, updateItem, deleteItem, setItem } from "./firebase/db";
import StudentDashboard from "./student/StudentDashboard";
import TeacherDashboard from "./teacher/TeacherDashboard";
import { textSimilarity, buildAISummary, exportPdfReport, exportExcelWorkbook } from "./teacher/teacherExports";

const LS_USER = "cb_user";
const LS_UI = "cb_ui";
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch {} };
const savedUI = () => lsGet(LS_UI) || {};

const CANVAS_HEIGHT = 560;
const DEVELOPMENT_STAGES = [
  { key: "shortlisted", label: "Shortlisted", emoji: "📌", cls: "bg-slate-100 text-slate-700 border-slate-300" },
  { key: "developing", label: "Under Development", emoji: "🛠️", cls: "bg-blue-100 text-blue-700 border-blue-300" },
  { key: "piloting", label: "Pilot / Testing", emoji: "🧪", cls: "bg-purple-100 text-purple-700 border-purple-300" },
  { key: "final", label: "Final Solution", emoji: "✅", cls: "bg-emerald-100 text-emerald-700 border-emerald-300" },
  { key: "implemented", label: "Implemented", emoji: "🚀", cls: "bg-amber-100 text-amber-800 border-amber-300" }
];

const CLUSTER_COLORS = [
  { bg: "bg-purple-50/60", border: "border-purple-300" },
  { bg: "bg-blue-50/60", border: "border-blue-300" },
  { bg: "bg-emerald-50/60", border: "border-emerald-300" },
  { bg: "bg-amber-50/60", border: "border-amber-300" }
];

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const todayStr = () => new Date().toISOString().slice(0, 10);
const yesterdayStr = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

const computeStreakUpdate = (student) => {
  const today = todayStr();
  const lastDate = student?.lastActiveDate || "";
  const streak = lastDate === today ? Math.max(1, student?.streak || 1) : lastDate === yesterdayStr() ? (student?.streak || 0) + 1 : 1;
  return { streak, lastActiveDate: today };
};

const MentionText = ({ text, names }) => {
  if (!text) return null;
  const list = [...new Set(names || [])].filter(Boolean).sort((a, b) => b.length - a.length);
  if (!list.length) return <>{text}</>;
  const re = new RegExp(`(@(?:${list.map(escapeRe).join("|")})(?![\\w]))`, "gi");
  return <>{text.split(re).map((p, i) => (i % 2 === 1 ? <span key={i} className="font-bold text-indigo-700 bg-indigo-100/70 rounded px-0.5">{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>;
};

const MentionInput = ({ value, onChange, names, placeholder, className = "", disabled, onEnter, autoFocus }) => {
  const [query, setQuery] = useState(null);
  const matches = query === null ? [] : [...new Set(names || [])].filter((n) => n.toLowerCase().includes(query)).slice(0, 5);
  return (
    <div className="relative flex-1 min-w-0">
      <input
        type="text" value={value} disabled={disabled} placeholder={placeholder} autoFocus={autoFocus}
        className={`${className} w-full`}
        onChange={(e) => {
          onChange(e.target.value);
          const m = /(^|\s)@([^@\n]{0,20})$/.exec(e.target.value.slice(0, e.target.selectionStart));
          setQuery(m ? m[2].toLowerCase() : null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setQuery(null);
          if (e.key === "Enter" && matches.length) { e.preventDefault(); onChange(value.replace(/@[^@\n]{0,20}$/, `@${matches[0]} `)); setQuery(null); return; }
          if (e.key === "Enter" && onEnter) { e.preventDefault(); onEnter(); }
        }}
        onBlur={() => setTimeout(() => setQuery(null), 150)}
      />
      {matches.length > 0 && (
        <div className="absolute bottom-full mb-1 left-0 z-30 w-48 bg-white border rounded-lg shadow-lg overflow-hidden">
          {matches.map((n) => <button key={n} type="button" onMouseDown={(e) => { e.preventDefault(); onChange(value.replace(/@[^@\n]{0,20}$/, `@${n} `)); setQuery(null); }} className="w-full text-left text-[11px] px-2.5 py-1.5 hover:bg-indigo-50">@{n}</button>)}
        </div>
      )}
    </div>
  );
};

const InlineEdit = ({ initial, names, onSave, onCancel }) => {
  const [val, setVal] = useState(initial || "");
  return (
    <div className="flex gap-1 mt-1">
      <MentionInput value={val} onChange={setVal} names={names} autoFocus onEnter={() => onSave(val)} className="text-[11px] px-2 py-1 border border-indigo-300 rounded bg-white" />
      <button type="button" onClick={() => onSave(val)} className="bg-indigo-600 text-white text-[10px] font-semibold px-2 rounded">Save</button>
      <button type="button" onClick={onCancel} className="bg-slate-100 text-slate-600 text-[10px] font-semibold px-2 rounded">Cancel</button>
    </div>
  );
};

const ActionBtns = ({ canEdit, canDelete, onEdit, onDelete }) => (
  <span className="inline-flex items-center gap-0.5 ml-1.5">
    {canEdit && <button type="button" onClick={onEdit} className="p-1 rounded text-slate-500 hover:text-indigo-600">✎</button>}
    {canDelete && <button type="button" onClick={onDelete} className="p-1 rounded text-slate-500 hover:text-red-600">✕</button>}
  </span>
);

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => lsGet(LS_USER));
  const [role, setRole] = useState(() => lsGet(LS_USER)?.role || "student");
  const [authReady, setAuthReady] = useState(false);
  const [currentStudentId, setCurrentStudentId] = useState("");
  const [studentCheckDone, setStudentCheckDone] = useState(false);

  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [problems, setProblems] = useState([]);
  const [selectedProblemId, setSelectedProblemId] = useState(() => savedUI().selectedProblemId || "");
  const [announcements, setAnnouncements] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [privateChats, setPrivateChats] = useState([]);
  const [problemComments, setProblemComments] = useState([]);
  const [developments, setDevelopments] = useState([]);

  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [, setSelectedStudentForAnalytics] = useState(null);
  const [viewFilter, setViewFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [popups, setPopups] = useState([]);

  const [newGroupName, setNewGroupName] = useState("");
  const [groupMemberInputs, setGroupMemberInputs] = useState({});
  const [newChatText, setNewChatText] = useState("");
  const [newProbCommentText, setNewProbCommentText] = useState("");
  const [newIdeaContent, setNewIdeaContent] = useState("");
  const [newIdeaColor, setNewIdeaColor] = useState("bg-yellow-200 border-yellow-400 text-yellow-900");
  const [newIdeaVisibility, setNewIdeaVisibility] = useState("class");
  const [newIdeaCommentMap, setNewIdeaCommentMap] = useState({});
  const [openIdeaCommentsId, setOpenIdeaCommentsId] = useState(null);

  const [editingProblem, setEditingProblem] = useState(null);
  const [teacherProblemTitle, setTeacherProblemTitle] = useState("");
  const [teacherProblemDesc, setTeacherProblemDesc] = useState("");
  const [teacherProblemDeadline, setTeacherProblemDeadline] = useState("");
  const [teacherProblemPeerVisible, setTeacherProblemPeerVisible] = useState(true);
  const [teacherProblemShared, setTeacherProblemShared] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [teacherTab, setTeacherTab] = useState(() => savedUI().teacherTab || "dashboard");
  const [queryProblemId, setQueryProblemId] = useState(() => savedUI().queryProblemId || "");
  const [newAnnouncementTitle, setNewAnnouncementTitle] = useState("");
  const [newAnnouncementText, setNewAnnouncementText] = useState("");
  const [replyTextMap, setReplyTextMap] = useState({});
  const [newStudentReplyMap, setNewStudentReplyMap] = useState({});
  const [timeLeft, setTimeLeft] = useState("");
  const canvasRef = useRef(null);

  const [showAISummary, setShowAISummary] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);

  const [developIdea, setDevelopIdea] = useState(null);
  const [devStage, setDevStage] = useState("shortlisted");
  const [devNote, setDevNote] = useState("");
  const [devGroupId, setDevGroupId] = useState("");
  const [devDeadline, setDevDeadline] = useState("");
  const [devVisibleToOthers, setDevVisibleToOthers] = useState(true);

  const [clusterThreshold, setClusterThreshold] = useState(0.35);
  const [expandedClusters, setExpandedClusters] = useState({});
  const [clusterSearch, setClusterSearch] = useState("");
  const [clusterFilter, setClusterFilter] = useState("all");
  const [clusterSort, setClusterSort] = useState("size");

  const showPopup = (title, message, type = "info") => {
    const id = "pop_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    setPopups((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => setPopups((prev) => prev.filter((p) => p.id !== id)), 5000);
  };

  useEffect(() => {
    const unsub = subscribeAuthState((fbUser) => {
      if (!fbUser) { lsDel(LS_USER); setCurrentUser(null); }
      else {
        const saved = lsGet(LS_USER);
        if (saved?.uid === fbUser.uid) { setCurrentUser((p) => p || saved); setRole(saved.role); }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (currentUser) lsSet(LS_UI, { teacherTab, selectedProblemId, queryProblemId });
  }, [currentUser, teacherTab, selectedProblemId, queryProblemId]);

  useEffect(() => {
    if (!currentUser || !authReady) return;
    const unsubs = [
      subscribeCollection("students", setStudents), subscribeCollection("groups", setGroups),
      subscribeCollection("problems", setProblems), subscribeCollection("ideas", setIdeas),
      subscribeCollection("problemComments", setProblemComments), subscribeCollection("privateChats", setPrivateChats),
      subscribeCollection("announcements", setAnnouncements), subscribeCollection("notifications", setNotifications),
      subscribeCollection("developments", setDevelopments)
    ];
    return () => unsubs.forEach((u) => u());
  }, [currentUser, authReady]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== "student" || studentCheckDone || !students.length) {
      if (currentUser?.role === "teacher") setStudentCheckDone(true);
      return;
    }
    const existing = students.find((s) => s.userId === currentUser.uid);
    if (existing) { setCurrentStudentId(existing.id); setStudentCheckDone(true); }
    else {
      const newId = "s_" + currentUser.uid.slice(0, 12);
      setItem("students", newId, {
        id: newId, userId: currentUser.uid, email: currentUser.email, name: currentUser.name,
        avatar: "🎓", groupId: "", ideasCount: 0, commentsCount: 0, upvotesGiven: 0,
        problemsAttempted: 0, attemptedProblems: [], streak: 0, lastActiveDate: "", lastActive: "Just now"
      });
      setCurrentStudentId(newId);
      setStudentCheckDone(true);
    }
  }, [currentUser, students, studentCheckDone]);

  const currentStudent = students.find((s) => s.id === currentStudentId) || null;
  const currentGroup = groups.find((g) => g.id === currentStudent?.groupId) || null;
  const mentionNames = useMemo(() => ["Teacher", ...students.map((st) => st.name)].filter(Boolean), [students]);
  const isProblemOwner = () => role === "teacher";
  const visibleProblems = problems;
  const activeProblem = visibleProblems.find((p) => p.id === selectedProblemId) || visibleProblems[0] || problems[0];
  const studentsCanSeeEachOther = activeProblem?.peerResponsesVisible !== false;
  const canManageActiveProblem = role === "teacher" && isProblemOwner(activeProblem);

  const leaderboardData = useMemo(() => [...students].map((s) => {
    const highRatedIdeas = ideas.filter((i) => i.studentId === s.id && (i.rating >= 4 || i.badge)).length;
    return { ...s, highRatedIdeas, score: (s.ideasCount * 10) + (highRatedIdeas * 15) + (s.upvotesGiven * 2) + ((s.streak || 0) * 5) };
  }).sort((a, b) => b.score - a.score), [students, ideas]);

  const participationData = useMemo(() => {
    const scored = students.map((s) => ({ ...s, pScore: (s.ideasCount || 0) + (s.commentsCount || 0) + (s.upvotesGiven || 0) }));
    const maxScore = Math.max(0, ...scored.map((s) => s.pScore));
    const avgScore = scored.length ? scored.reduce((a, s) => a + s.pScore, 0) / scored.length : 0;
    return scored.map((s) => {
      const status = s.pScore === 0 ? { key: "none", label: "No Participation", emoji: "🚫", cls: "bg-red-100 text-red-700 border-red-200", note: "No activity yet" }
        : s.pScore >= maxScore * 0.7 ? { key: "top", label: "Most Active", emoji: "🌟", cls: "bg-emerald-100 text-emerald-700 border-emerald-200", note: "Top participant" }
        : s.pScore >= avgScore ? { key: "active", label: "Active", emoji: "✅", cls: "bg-blue-100 text-blue-700 border-blue-200", note: "Good" }
        : { key: "low", label: "Low Participation", emoji: "🟡", cls: "bg-amber-100 text-amber-700 border-amber-200", note: "Below average" };
      return { ...s, status };
    }).sort((a, b) => b.pScore - a.pScore);
  }, [students]);

  const clusteredIdeasByProblem = useMemo(() => {
    const result = {};
    problems.forEach((prob) => {
      const probIdeas = ideas.filter((i) => i.problemId === prob.id);
      const clusters = [];
      const used = new Set();
      probIdeas.forEach((idea, i) => {
        if (used.has(idea.id)) return;
        const cluster = { id: `cluster_${prob.id}_${i}`, items: [idea], avgRating: 0, totalVotes: idea.votes || 0, topBadge: idea.badge || "" };
        used.add(idea.id);
        probIdeas.forEach((other, j) => {
          if (j > i && !used.has(other.id) && textSimilarity(idea.content, other.content) >= clusterThreshold) {
            cluster.items.push(other);
            used.add(other.id);
          }
        });
        const rated = cluster.items.filter((x) => x.rating > 0);
        cluster.avgRating = rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0;
        cluster.totalVotes = cluster.items.reduce((s, x) => s + (x.votes || 0), 0);
        cluster.topBadge = cluster.items.map((x) => x.badge).find(Boolean) || "";
        clusters.push(cluster);
      });
      result[prob.id] = clusters.sort((a, b) => b.items.length - a.items.length || b.totalVotes - a.totalVotes);
    });
    return result;
  }, [ideas, problems, clusterThreshold]);

  const clusterSimilarityMap = useMemo(() => {
    const map = {};
    Object.values(clusteredIdeasByProblem).forEach((clusters) => clusters.forEach((cluster) => {
      if (cluster.items.length < 2) return;
      cluster.items.forEach((idea) => {
        map[idea.id] = {
          similarTo: cluster.items.filter((o) => o.id !== idea.id).map((o) => ({ id: o.id, name: o.studentName, sim: textSimilarity(idea.content, o.content) }))
        };
      });
    }));
    return map;
  }, [clusteredIdeasByProblem]);

  const totalSimilarClusters = useMemo(() => Object.values(clusteredIdeasByProblem).reduce((sum, cs) => sum + cs.filter((c) => c.items.length >= 2).length, 0), [clusteredIdeasByProblem]);

  useEffect(() => {
    if (!activeProblem?.deadline) { setTimeLeft("No Deadline"); return; }
    const timer = setInterval(() => {
      const diff = new Date(activeProblem.deadline).getTime() - Date.now();
      if (diff <= 0) setTimeLeft("Expired");
      else setTimeLeft(`${Math.floor((diff / 3600000) % 24)}h ${Math.floor((diff / 60000) % 60)}m ${Math.floor((diff / 1000) % 60)}s`);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeProblem]);

  const addNotification = (text, { audience = "all", studentId = null, teacherId = null } = {}) =>
    addItem("notifications", { text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), audience, studentId, teacherId });

  const visibleNotifications = useMemo(() => notifications.filter((n) => {
    const aud = n.audience || "all";
    if (role === "student") return aud === "all" || aud === "students" || (aud === "student" && n.studentId === currentStudentId);
    return aud === "all" || aud === "teachers" || aud === "teacher";
  }), [notifications, role, currentStudentId]);

  const notifyMentions = async (text, where) => {
    if (!text) return;
    const me = currentUser?.name || currentStudent?.name || "Someone";
    for (const st of students) {
      if (st.id !== currentStudentId && new RegExp("@" + escapeRe(st.name) + "(?![\\w])", "i").test(text)) {
        await addNotification(`🔔 ${me} mentioned you ${where}`, { audience: "student", studentId: st.id });
      }
    }
  };

  const handleLogin = (user) => {
    const fullUser = { ...user, name: user.role === "student" && (!user.name || user.name === "Student User") ? "Student" : user.name };
    setCurrentUser(fullUser); setRole(user.role); setStudentCheckDone(false); lsSet(LS_USER, fullUser);
  };
  const handleLogout = async () => { lsDel(LS_USER); lsDel(LS_UI); await logoutFirebaseUser(); setCurrentUser(null); };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim() || !currentStudent) return;
    const newGId = "g_" + Date.now();
    await addItem("groups", { id: newGId, name: newGroupName, members: [currentStudentId] });
    await updateItem("students", currentStudentId, { groupId: newGId });
    setNewGroupName("");
  };
  const handleAddMemberToGroup = async (targetGroupId, e) => {
    e?.preventDefault();
    const name = (groupMemberInputs[targetGroupId] || "").trim();
    const targetGroup = groups.find((g) => g.id === targetGroupId);
    if (!name || !targetGroup) return;
    const newSId = "s_" + Date.now();
    await setItem("students", newSId, { id: newSId, name, avatar: "🎓", groupId: targetGroupId, ideasCount: 0, commentsCount: 0, upvotesGiven: 0, problemsAttempted: 0, attemptedProblems: [], streak: 0, lastActiveDate: "", lastActive: "Just now" });
    await updateItem("groups", targetGroupId, { members: [...targetGroup.members, newSId] });
    setGroupMemberInputs({ ...groupMemberInputs, [targetGroupId]: "" });
  };
  const handleRemoveMemberFromGroup = async (targetGroupId, studentId) => {
    const targetGroup = groups.find((g) => g.id === targetGroupId);
    if (!targetGroup) return;
    await updateItem("groups", targetGroupId, { members: targetGroup.members.filter((id) => id !== studentId) });
    await updateItem("students", studentId, { groupId: "" });
  };
  const handleSendPrivateChat = async (e) => {
    e.preventDefault();
    if (!newChatText.trim() || !currentGroup || !currentStudent) return;
    await addItem("privateChats", { groupId: currentGroup.id, studentId: currentStudentId, sender: currentUser.name, text: newChatText, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    await updateItem("students", currentStudentId, { commentsCount: (currentStudent.commentsCount || 0) + 1, lastActive: "Just now", ...computeStreakUpdate(currentStudent) });
    await notifyMentions(newChatText, "in your group chat");
    setNewChatText("");
  };
  const handleSendProblemComment = async (e) => {
    e.preventDefault();
    if (!newProbCommentText.trim() || !currentStudent || !activeProblem) return;
    await addItem("problemComments", { problemId: activeProblem.id, studentId: currentStudentId, studentName: currentUser.name, text: newProbCommentText, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), teacherReply: "", studentReplies: [] });
    await updateItem("students", currentStudentId, { commentsCount: (currentStudent.commentsCount || 0) + 1, lastActive: "Just now", ...computeStreakUpdate(currentStudent) });
    await addNotification(`❓ ${currentUser.name} asked a question`, { audience: "teacher" });
    setNewProbCommentText("");
  };
  const handleAddIdea = async () => {
    if (!newIdeaContent.trim() || !currentStudent || !activeProblem) return;
    await addItem("ideas", {
      problemId: activeProblem.id, groupId: currentGroup?.id || "g_public", groupName: currentGroup?.name || "Independent",
      studentId: currentStudent.id, studentName: currentUser.name, content: newIdeaContent, color: newIdeaColor,
      tag: "General", votes: 1, teacherReply: "", rating: 0, badge: "", visibleToStudents: true, teacherOnly: newIdeaVisibility === "teacher"
    });
    await updateItem("students", currentStudentId, { ideasCount: (currentStudent.ideasCount || 0) + 1, lastActive: "Just now", ...computeStreakUpdate(currentStudent) });
    showPopup("💡 New Idea Posted", `${currentUser.name}: "${newIdeaContent.slice(0, 60)}"`, "idea");
    setNewIdeaContent(""); setNewIdeaVisibility("class");
  };
  const handleUpvoteIdea = async (id) => {
    const idea = ideas.find((i) => i.id === id);
    if (!idea || !currentStudent) return;
    await updateItem("ideas", id, { votes: (idea.votes || 0) + 1 });
    await updateItem("students", currentStudentId, { upvotesGiven: (currentStudent.upvotesGiven || 0) + 1, ...computeStreakUpdate(currentStudent) });
  };
  const handleAddIdeaComment = async (ideaId) => {
    const text = (newIdeaCommentMap[ideaId] || "").trim();
    const idea = ideas.find((i) => i.id === ideaId);
    if (!text || !idea) return;
    await updateItem("ideas", ideaId, { ideaComments: [...(idea.ideaComments || []), { id: "ic_" + Date.now(), studentId: currentStudentId, studentName: currentUser.name, text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }] });
    setNewIdeaCommentMap({ ...newIdeaCommentMap, [ideaId]: "" });
  };
  const handleToggleIdeaVisibility = (ideaId) => {
    const idea = ideas.find((i) => i.id === ideaId);
    if (idea) updateItem("ideas", ideaId, { visibleToStudents: idea.visibleToStudents === false });
  };
  const handleToggleTeacherOnly = (ideaId) => {
    const idea = ideas.find((i) => i.id === ideaId);
    if (idea) updateItem("ideas", ideaId, { teacherOnly: !idea.teacherOnly });
  };
  const handleToggleStudentsVisibility = (probId) => {
    const prob = problems.find((p) => p.id === probId);
    if (prob) updateItem("problems", probId, { peerResponsesVisible: prob.peerResponsesVisible === false });
  };
  const handleSaveProblem = async (e) => {
    e.preventDefault();
    if (!teacherProblemTitle.trim()) return;
    if (editingProblem) {
      await updateItem("problems", editingProblem.id, { title: teacherProblemTitle, description: teacherProblemDesc, deadline: teacherProblemDeadline, peerResponsesVisible: teacherProblemPeerVisible, sharedWithTeachers: teacherProblemShared });
      setEditingProblem(null);
    } else {
      const id = "p_" + Date.now();
      await setItem("problems", id, { id, title: teacherProblemTitle, description: teacherProblemDesc || "Collaborative solution design.", createdTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), deadline: teacherProblemDeadline || "2026-12-31T23:59", peerResponsesVisible: teacherProblemPeerVisible, sharedWithTeachers: teacherProblemShared, teacherId: currentUser.uid, teacherName: currentUser.name });
      setSelectedProblemId(id);
    }
    setShowTeacherModal(false);
  };
  const handleDeleteProblem = async (probId) => { if (confirm("Delete this problem?")) await deleteItem("problems", probId); };
  const handleEditProblemClick = (prob) => { setEditingProblem(prob); setTeacherProblemTitle(prob.title); setTeacherProblemDesc(prob.description); setTeacherProblemDeadline(prob.deadline || ""); setTeacherProblemPeerVisible(prob.peerResponsesVisible !== false); setTeacherProblemShared(!!prob.sharedWithTeachers); setShowTeacherModal(true); };
  const handleRateIdea = (ideaId, rating) => updateItem("ideas", ideaId, { rating });
  const handleSetBadge = (ideaId, badge) => updateItem("ideas", ideaId, { badge });
  const handleBulkRateCluster = async (cluster, rating) => { for (const idea of cluster.items) await updateItem("ideas", idea.id, { rating }); };
  const handleBulkBadgeCluster = async (cluster, badge) => { for (const idea of cluster.items) await updateItem("ideas", idea.id, { badge }); };
  const toggleCluster = (id) => setExpandedClusters((p) => ({ ...p, [id]: !p[id] }));
  const getDevelopment = (ideaId) => developments.find((d) => d.ideaId === ideaId);
  const handleOpenDevelop = (idea) => {
    const d = getDevelopment(idea.id);
    setDevelopIdea(idea); setDevStage(d?.stage || "shortlisted"); setDevNote(d?.note || ""); setDevGroupId(d?.groupId || idea.groupId || ""); setDevDeadline(d?.deadline || ""); setDevVisibleToOthers(d?.visibleToOthers !== false);
  };
  const handleSaveDevelopment = async (e) => {
    e.preventDefault();
    if (!developIdea) return;
    const grp = groups.find((g) => g.id === devGroupId);
    const payload = { ideaId: developIdea.id, stage: devStage, note: devNote, groupId: devGroupId, groupName: grp?.name || "Whole Class", deadline: devDeadline, visibleToOthers: devVisibleToOthers, updatedAt: new Date().toLocaleString() };
    const existing = getDevelopment(developIdea.id);
    if (existing) await updateItem("developments", existing.id, payload);
    else await setItem("developments", developIdea.id, { id: "dev_" + Date.now(), createdAt: new Date().toLocaleString(), ...payload });
    setDevelopIdea(null);
  };
  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnouncementTitle.trim() || !newAnnouncementText.trim()) return;
    await addItem("announcements", { title: newAnnouncementTitle, content: newAnnouncementText, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
    setNewAnnouncementTitle(""); setNewAnnouncementText("");
  };
  const handleReplyToIdea = async (ideaId) => { if (replyTextMap[ideaId]?.trim()) { await updateItem("ideas", ideaId, { teacherReply: replyTextMap[ideaId] }); setReplyTextMap({ ...replyTextMap, [ideaId]: "" }); } };
  const handleReplyToComment = async (commentId) => { if (replyTextMap[commentId]?.trim()) { await updateItem("problemComments", commentId, { teacherReply: replyTextMap[commentId] }); setReplyTextMap({ ...replyTextMap, [commentId]: "" }); } };
  const handleStudentReplyToComment = async (commentId) => {
    const t = (newStudentReplyMap[commentId] || "").trim();
    const pc = problemComments.find((c) => c.id === commentId);
    if (!t || !pc) return;
    await updateItem("problemComments", commentId, { studentReplies: [...(pc.studentReplies || []), { id: "scr_" + Date.now(), studentId: currentStudentId, studentName: currentUser.name, text: t, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }] });
    setNewStudentReplyMap({ ...newStudentReplyMap, [commentId]: "" });
  };
  const handleEditChat = async (id, text) => { await updateItem("privateChats", id, { text: text.trim(), edited: true }); setEditing(null); };
  const handleDeleteChat = async (chat) => { if (confirm("Delete this message?")) await deleteItem("privateChats", chat.id); };
  const handleEditIdeaComment = async (idea, cid, text) => { await updateItem("ideas", idea.id, { ideaComments: (idea.ideaComments || []).map((c) => c.id === cid ? { ...c, text: text.trim(), edited: true } : c) }); setEditing(null); };
  const handleDeleteIdeaComment = async (idea, c) => { if (confirm("Delete this comment?")) await updateItem("ideas", idea.id, { ideaComments: (idea.ideaComments || []).filter((x) => x.id !== c.id) }); };
  const handleEditQuestion = async (pc, text) => { await updateItem("problemComments", pc.id, { text: text.trim(), edited: true }); setEditing(null); };
  const handleDeleteQuestion = async (pc) => { if (confirm("Delete this question?")) await deleteItem("problemComments", pc.id); };
  const handleEditStudentReply = async (pc, rid, text) => { await updateItem("problemComments", pc.id, { studentReplies: (pc.studentReplies || []).map((r) => r.id === rid ? { ...r, text: text.trim(), edited: true } : r) }); setEditing(null); };
  const handleDeleteStudentReply = async (pc, sr) => { if (confirm("Delete this reply?")) await updateItem("problemComments", pc.id, { studentReplies: (pc.studentReplies || []).filter((r) => r.id !== sr.id) }); };
  const handleDeleteIdea = async (idea) => { if (idea.studentId === currentStudentId && confirm("Delete this post?")) await deleteItem("ideas", idea.id); };

  const handleGenerateAISummary = () => {
    setGeneratingSummary(true);
    setTimeout(() => { setAiSummary(buildAISummary(activeProblem, ideas)); setGeneratingSummary(false); setShowAISummary(true); }, 500);
  };
  const handleExportReport = () => exportPdfReport({ currentUser, activeProblem, groups, students, ideas });
  const handleExportExcel = () => {
    const filename = exportExcelWorkbook({
      currentUser, role, visibleProblems, problems, groups, students, ideas,
      developments, problemComments, announcements, leaderboardData, participationData,
      clusteredIdeasByProblem, clusterSimilarityMap, totalSimilarClusters, DEVELOPMENT_STAGES, isProblemOwner
    });
    showPopup("⬇️ Full Export Complete", `Downloaded "${filename}".`, "info");
  };

  if (!authReady) return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm">Loading…</div>;
  if (!currentUser) return <Login onLogin={handleLogin} />;

  const displayedIdeas = ideas.filter((i) => {
    if (i.problemId !== activeProblem?.id) return false;
    if (role === "student") {
      if (i.teacherOnly && i.studentId !== currentStudentId) return false;
      if (i.visibleToStudents === false && i.studentId !== currentStudentId) return false;
      if (!studentsCanSeeEachOther) return i.studentId === currentStudentId;
    }
    return viewFilter === "my-group" ? i.groupId === currentGroup?.id : true;
  });
  const visibleProblemComments = problemComments.filter((pc) => pc.problemId === activeProblem?.id && (role !== "student" || studentsCanSeeEachOther || pc.studentId === currentStudentId));

  const sharedProps = {
    showSidebar, setShowSidebar, leaderboardData, currentStudentId, developments, ideas,
    DEVELOPMENT_STAGES, groups, students, currentGroup, handleRemoveMemberFromGroup,
    groupMemberInputs, setGroupMemberInputs, handleAddMemberToGroup, newGroupName, setNewGroupName,
    handleCreateGroup, privateChats, currentStudent, editing, setEditing, mentionNames,
    handleEditChat, handleDeleteChat, MentionText, MentionInput, InlineEdit, ActionBtns,
    newChatText, setNewChatText, handleSendPrivateChat, activeProblem, studentsCanSeeEachOther,
    timeLeft, visibleProblems, selectedProblemId, setSelectedProblemId, newIdeaContent, setNewIdeaContent,
    newIdeaColor, setNewIdeaColor, newIdeaVisibility, setNewIdeaVisibility, handleAddIdea,
    displayedIdeas, viewFilter, setViewFilter, CANVAS_HEIGHT, getDevelopment, handleUpvoteIdea,
    handleToggleTeacherOnly, handleDeleteIdea, openIdeaCommentsId, setOpenIdeaCommentsId,
    newIdeaCommentMap, setNewIdeaCommentMap, handleAddIdeaComment, handleEditIdeaComment,
    handleDeleteIdeaComment, visibleProblemComments, newProbCommentText, setNewProbCommentText,
    handleSendProblemComment, newStudentReplyMap, setNewStudentReplyMap, handleStudentReplyToComment,
    handleEditQuestion, handleDeleteQuestion, handleEditStudentReply, handleDeleteStudentReply,
    clusteredIdeasByProblem, isProblemOwner, handleEditProblemClick, handleDeleteProblem,
    handleToggleStudentsVisibility, participationData, currentUser, handleGenerateAISummary,
    generatingSummary, handleExportExcel, handleExportReport, setEditingProblem,
    setTeacherProblemTitle, setTeacherProblemDesc, setTeacherProblemDeadline,
    setTeacherProblemPeerVisible, setTeacherProblemShared, setShowTeacherModal,
    canManageActiveProblem, teacherTab, setTeacherTab, setQueryProblemId, canvasRef,
    newAnnouncementTitle, setNewAnnouncementTitle, newAnnouncementText, setNewAnnouncementText,
    handleCreateAnnouncement, setSelectedStudentForAnalytics, queryProblem: visibleProblems.find((p) => p.id === queryProblemId) || null,
    clusterSearch, setClusterSearch, clusterFilter, setClusterFilter, setExpandedClusters,
    clusterSort, setClusterSort, clusterThreshold, setClusterThreshold, CLUSTER_COLORS,
    expandedClusters, toggleCluster, handleBulkRateCluster, handleBulkBadgeCluster,
    handleToggleIdeaVisibility, handleOpenDevelop, handleRateIdea, handleSetBadge,
    replyTextMap, setReplyTextMap, handleReplyToIdea, handleReplyToComment, problemComments
  };



  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-sans break-words [overflow-x:clip]">
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80 max-w-[90vw]">
        {popups.map((p) => (
          <div key={p.id} className="rounded-xl shadow-xl border p-3.5 flex items-start gap-3 bg-slate-900 border-slate-700 text-slate-50">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5" />
            <div className="flex-1 min-w-0"><p className="text-xs font-bold">{p.title}</p><p className="text-[11px] opacity-90">{p.message}</p></div>
            <button onClick={() => setPopups((prev) => prev.filter((x) => x.id !== p.id))}><X className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>

      {showSidebar && <div className="fixed inset-0 bg-slate-900/50 z-[55] lg:hidden" onClick={() => setShowSidebar(false)} />}

      <header className="bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 py-3 flex items-center justify-between gap-2 shadow-md sticky top-0 z-50">
        <div className="flex items-center gap-2 sm:gap-3">
          <button onClick={() => setShowSidebar(true)} className="lg:hidden p-2 bg-slate-800 rounded-lg border border-slate-700"><Menu className="w-5 h-5" /></button>
          <div>
            <h1 className="font-extrabold text-base sm:text-lg leading-tight">Class<span className="text-orange-500">Brainstorm</span></h1>
            <p className="hidden sm:block text-xs text-slate-400">Share ideas together</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <span className="hidden sm:flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5 rounded-xl border bg-slate-800 border-slate-700">
            {role === "teacher" ? <><Shield className="w-4 h-4 text-emerald-400" /> Teacher View</> : <><Users className="w-4 h-4 text-indigo-300" /> Student View</>}
          </span>
          <div className="relative">
            <button onClick={() => setShowNotifDropdown(!showNotifDropdown)} className="p-2 bg-slate-800 rounded-lg relative"><Bell className="w-4 h-4" /></button>
            {showNotifDropdown && (
              <div className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-white text-slate-800 rounded-xl shadow-xl border z-50 max-h-60 overflow-y-auto divide-y">
                {visibleNotifications.map((n) => <div key={n.id} className="p-2.5 text-xs">{n.text}</div>)}
              </div>
            )}
          </div>
          <button onClick={handleLogout} className="p-2 bg-slate-800 hover:bg-red-900/40 text-slate-300 hover:text-red-400 rounded-lg border border-slate-700"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      {announcements.length > 0 && (
        <div className="bg-indigo-900 text-indigo-100 px-3 sm:px-6 py-2 border-b border-indigo-800 flex items-center gap-3 text-xs">
          <Megaphone className="w-4 h-4 text-indigo-300 flex-shrink-0" />
          <div className="flex-1 truncate"><span className="font-bold mr-2">[{announcements[0].title}]:</span><span>{announcements[0].content}</span></div>
        </div>
      )}

      {role === "student" && currentStudent && <StudentDashboard {...sharedProps} />}
      {role === "teacher" && <TeacherDashboard {...sharedProps} />}

      {showTeacherModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-xl border">
            <h3 className="text-base font-bold mb-4">{editingProblem ? "Edit Problem" : "New Problem"}</h3>
            <form onSubmit={handleSaveProblem} className="space-y-3">
              <input type="text" required placeholder="Problem Title" value={teacherProblemTitle} onChange={(e) => setTeacherProblemTitle(e.target.value)} className="w-full text-xs px-3 py-2 border rounded-lg" />
              <textarea rows="3" placeholder="Description" value={teacherProblemDesc} onChange={(e) => setTeacherProblemDesc(e.target.value)} className="w-full text-xs px-3 py-2 border rounded-lg" />
              <input type="datetime-local" value={teacherProblemDeadline} onChange={(e) => setTeacherProblemDeadline(e.target.value)} className="w-full text-xs px-3 py-2 border rounded-lg" />
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={teacherProblemPeerVisible} onChange={(e) => setTeacherProblemPeerVisible(e.target.checked)} /> Students can see each other</label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowTeacherModal(false)} className="px-4 py-2 bg-slate-100 rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {developIdea && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-xl border">
            <h3 className="text-base font-bold mb-3 flex items-center gap-2"><Rocket className="w-4 h-4 text-indigo-600" /> Assign Task</h3>
            <form onSubmit={handleSaveDevelopment} className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {DEVELOPMENT_STAGES.map((s) => <button key={s.key} type="button" onClick={() => setDevStage(s.key)} className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${devStage === s.key ? "ring-2 ring-indigo-400 " + s.cls : "bg-white"}`}>{s.emoji} {s.label}</button>)}
              </div>
              <select value={devGroupId} onChange={(e) => setDevGroupId(e.target.value)} className="w-full text-xs px-3 py-2 border rounded-lg bg-white">
                <option value="">— No group / whole class —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <textarea rows="3" value={devNote} onChange={(e) => setDevNote(e.target.value)} placeholder="Next step..." className="w-full text-xs px-3 py-2 border rounded-lg" />
              <input type="datetime-local" value={devDeadline} onChange={(e) => setDevDeadline(e.target.value)} className="w-full text-xs px-3 py-2 border rounded-lg" />
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={devVisibleToOthers} onChange={(e) => setDevVisibleToOthers(e.target.checked)} /> Visible to other students</label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDevelopIdea(null)} className="px-4 py-2 bg-slate-100 rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">Assign Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAISummary && aiSummary && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border max-h-[85vh] overflow-y-auto text-xs space-y-3">
            <div className="flex justify-between items-center pb-2 border-b"><span className="font-bold text-purple-700 flex items-center gap-2"><Sparkles className="w-4 h-4" /> AI Summary</span><button onClick={() => setShowAISummary(false)}><X className="w-4 h-4" /></button></div>
            <p className="font-bold">{aiSummary.problemTitle} — {aiSummary.totalIdeas} ideas, {aiSummary.totalVotes} votes</p>
            {aiSummary.topThemes.map((t) => <div key={t.tag} className="flex justify-between"><span>{t.tag}</span><span>{t.count} ({t.pct}%)</span></div>)}
          </div>
        </div>
      )}
    </div>
  );
}
