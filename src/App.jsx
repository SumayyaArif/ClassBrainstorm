import React, { useState, useEffect, useRef, useMemo } from "react";
import { Users, Shield, Bell, Megaphone, LogOut, CheckCircle2, X, Menu, Rocket, Sparkles, Sun, Moon, MessagesSquare } from "lucide-react";
import Login from "./auth/Login";
import LandingPage from "./landing/LandingPage";
import FeedbackPage from "./landing/FeedbackWall";
import { logoutFirebaseUser, subscribeAuthState } from "./auth/auth";
import { subscribeCollection, addItem, updateItem, deleteItem, setItem } from "./firebase/db";
import StudentDashboard from "./student/StudentDashboard";
import TeacherDashboard from "./teacher/TeacherDashboard";
import { textSimilarity, getSharedKeywords, buildAISummary, exportPdfReport, exportExcelWorkbook } from "./teacher/teacherExports";

import { collection, doc, query, where, onSnapshot, getDocsFromServer, writeBatch, arrayUnion, arrayRemove } from "firebase/firestore";
import { db } from "./firebase/firebase";

const LS_USER = "cb_user";
const LS_UI = "cb_ui";
// theme hamesha yaad rahe; login aur screen sirf is tab tak
const store = (k) => (k === "cb_theme" ? localStorage : sessionStorage);
const lsGet = (k) => { try { return JSON.parse(store(k).getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { store(k).setItem(k, JSON.stringify(v)); } catch {} };
const lsDel = (k) => { try { store(k).removeItem(k); } catch {} };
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
  { bg: "bg-purple-50/60 dark:bg-purple-950/30", border: "border-purple-300 dark:border-purple-800" },
  { bg: "bg-blue-50/60 dark:bg-blue-950/30", border: "border-blue-300 dark:border-blue-800" },
  { bg: "bg-emerald-50/60 dark:bg-emerald-950/30", border: "border-emerald-300 dark:border-emerald-800" },
  { bg: "bg-amber-50/60 dark:bg-amber-950/30", border: "border-amber-300 dark:border-amber-800" }
];

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const nowTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/* ---------- everything below is computed from REAL records (ideas, comments, chats) ---------- */
// Firestore createdAt -> ms (null = write still pending => "now"; missing on very old docs => 0)
const tsOf = (c) => (c?.seconds ? c.seconds * 1000 : c === null ? Date.now() : 0);
// ids like "ic_1712345678901" / "scr_1712345678901" carry their creation time
const idTs = (id) => { const m = /_(\d{10,})$/.exec(String(id || "")); return m ? Number(m[1]) : 0; };
const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const timeAgo = (ts) => {
  if (!ts) return "No activity yet";
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return "Just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
};
const streakFromStamps = (stamps) => {
  const days = new Set(stamps.map(dayKey));
  const d = new Date();
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // today not active yet -> streak may still be alive from yesterday
  let streak = 0;
  while (days.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
};
// only a "last seen" marker is stored on the student document; counts/streak are derived from real data
const activityPatch = () => ({ lastActiveAt: Date.now() });

const MentionText = ({ text, names }) => {
  if (!text) return null;
  const list = [...new Set(names || [])].filter(Boolean).sort((a, b) => b.length - a.length);
  if (!list.length) return <>{text}</>;
  const re = new RegExp(`(@(?:${list.map(escapeRe).join("|")})(?![\\w]))`, "gi");
  return <>{text.split(re).map((p, i) => (i % 2 === 1 ? <span key={i} className="font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100/70 dark:bg-indigo-900/40 rounded px-0.5">{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>;
};

const MentionInput = ({ value, onChange, names, placeholder, className = "", disabled, onEnter, autoFocus }) => {
  const [query, setQuery] = useState(null);
  const matches = query === null ? [] : [...new Set(names || [])].filter((n) => n.toLowerCase().includes(query)).slice(0, 5);
  return (
    <div className="relative flex-1 min-w-0">
      <input
        type="text" value={value} disabled={disabled} placeholder={placeholder} autoFocus={autoFocus}
        className={`field ${className} w-full`}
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
        <div className="absolute bottom-full mb-1 left-0 z-30 w-48 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden">
          {matches.map((n) => <button key={n} type="button" onMouseDown={(e) => { e.preventDefault(); onChange(value.replace(/@[^@\n]{0,20}$/, `@${n} `)); setQuery(null); }} className="w-full text-left text-[11px] px-2.5 py-1.5 hover:bg-indigo-50 dark:hover:bg-slate-700">@{n}</button>)}
        </div>
      )}
    </div>
  );
};

const InlineEdit = ({ initial, names, onSave, onCancel }) => {
  const [val, setVal] = useState(initial || "");
  return (
    <div className="flex gap-1 mt-1">
      <MentionInput value={val} onChange={setVal} names={names} autoFocus onEnter={() => onSave(val)} className="text-[11px] px-2 py-1" />
      <button type="button" onClick={() => onSave(val)} className="bg-indigo-600 text-white text-[10px] font-semibold px-2 rounded">Save</button>
      <button type="button" onClick={onCancel} className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-semibold px-2 rounded">Cancel</button>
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
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const [theme, setTheme] = useState(() => lsGet("cb_theme") || savedUI().theme || "light");
  const [studentView, setStudentView] = useState(() => savedUI().studentView || "board");

  const [rawStudents, setStudents] = useState([]);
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
  const [selectedStudentForAnalytics, setSelectedStudentForAnalytics] = useState(null);
  const [viewFilter, setViewFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [popups, setPopups] = useState([]);

  const [studentSearch, setStudentSearch] = useState("");
  const [memberSearchQuery, setMemberSearchQuery] = useState("");
  const [pendingMembers, setPendingMembers] = useState([]);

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

  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onHash = () => { setHash(window.location.hash); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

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

  /* ---------- students: every number is derived from the real collections ---------- */
  const students = useMemo(() => {
    const acc = {};
    const get = (id) => (acc[id] ||= { ideas: 0, comments: 0, votes: 0, stamps: [] });
    ideas.forEach((i) => {
      if (i.studentId) { const a = get(i.studentId); a.ideas++; a.stamps.push(tsOf(i.createdAt)); }
      (i.votedBy || []).forEach((v) => { get(v).votes++; });
      (i.ideaComments || []).forEach((cm) => { if (cm.studentId) { const a = get(cm.studentId); a.comments++; a.stamps.push(idTs(cm.id)); } });
    });
    problemComments.forEach((pc) => {
      if (pc.studentId) { const a = get(pc.studentId); a.comments++; a.stamps.push(tsOf(pc.createdAt)); }
      (pc.studentReplies || []).forEach((r) => { if (r.studentId) { const a = get(r.studentId); a.comments++; a.stamps.push(idTs(r.id)); } });
    });
    privateChats.forEach((ch) => { if (ch.studentId) { const a = get(ch.studentId); a.comments++; a.stamps.push(tsOf(ch.createdAt)); } });
    // a profile with no linked account and no real activity is leftover test data -> not shown
    return rawStudents.filter((s) => s.userId || acc[s.id]).map((s) => {
      const a = acc[s.id] || { ideas: 0, comments: 0, votes: 0, stamps: [] };
      const stamps = [...a.stamps, typeof s.lastActiveAt === "number" ? s.lastActiveAt : 0].filter(Boolean);
      const lastActiveAt = stamps.length ? Math.max(...stamps) : 0;
      return { ...s, ideasCount: a.ideas, commentsCount: a.comments, upvotesGiven: a.votes, streak: streakFromStamps(stamps), lastActiveAt, lastActive: timeAgo(lastActiveAt) };
    });
  }, [rawStudents, ideas, problemComments, privateChats]);

  /* ---------- theme (light / dark) ---------- */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    lsSet("cb_theme", theme); // theme is remembered everywhere (also on the login page)
    if (currentUser) lsSet(LS_UI, { ...savedUI(), theme, teacherTab, selectedProblemId, queryProblemId, studentView });
  }, [theme, currentUser, teacherTab, selectedProblemId, queryProblemId, studentView]);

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
    if (!currentUser || !authReady) return;
    const unsubs = [
      subscribeCollection("students", (d) => { setStudents(d); setStudentsLoaded(true); }), // group.id hamesha asli Firestore document id ho (purane groups mein alag thi)
      onSnapshot(collection(db, "groups"), (snap) => setGroups(snap.docs.map((d) => ({ ...d.data(), id: d.id })))),
      subscribeCollection("problems", setProblems), subscribeCollection("ideas", setIdeas),
      subscribeCollection("problemComments", setProblemComments), subscribeCollection("privateChats", setPrivateChats),
      subscribeCollection("announcements", setAnnouncements), subscribeCollection("notifications", setNotifications),
      subscribeCollection("developments", setDevelopments)
    ];
    return () => unsubs.forEach((u) => u());
  }, [currentUser, authReady]);

  /* signed-up accounts ("users"): sirf inhi ko group mein add kiya ja sakta hai */
  const [accounts, setAccounts] = useState(null);
  useEffect(() => {
    if (!currentUser || !authReady) return;
    return onSnapshot(
      collection(db, "users"),
      (snap) => setAccounts(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
      (err) => { console.warn("Could not read users:", err); setAccounts(null); }
    );
  }, [currentUser, authReady]);

  const registeredStudents = useMemo(() => {
    if (!accounts) return students.filter((s) => s.userId);
    return accounts.filter((u) => u.role === "student").map((u) =>
      students.find((s) => s.userId === u.uid) ||
      { id: "s_" + u.uid.slice(0, 12), userId: u.uid, email: u.email || "", name: u.name || "Student", avatar: "🎓", isNew: true });
  }, [accounts, students]);

  /* purane groups (bina v: 2) sab delete; naye groups mein v: 2 hota hai */
  useEffect(() => {
    groups.filter((g) => g.v !== 2).forEach((g) =>
      deleteItem("groups", g.id).catch((err) => console.warn("Old group delete failed:", err)));
  }, [groups]);

  /* jis group mein koi registered member na bache woh khud delete ho jata hai */
  useEffect(() => {
    if (!currentUser || !authReady || !studentsLoaded) return;
    groups
      .filter((g) => g.v === 2 && !rawStudents.some((s) => s.groupId === g.id && s.userId))
      .forEach(async (g) => {
        try {
          // delete se pehle server se confirm, taake purane data par ghalat delete na ho
          const snap = await getDocsFromServer(query(collection(db, "students"), where("groupId", "==", g.id)));
          if (!snap.docs.some((d) => d.data().userId)) await deleteItem("groups", g.id);
        } catch (err) { console.warn("Auto-delete of empty group failed:", err); }
      });
  }, [groups, rawStudents, studentsLoaded, currentUser, authReady]);

  /* find (or create) the student profile of the logged-in student */
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === "teacher") { setStudentCheckDone(true); return; }
    if (studentCheckDone || !studentsLoaded) return;
    const existing = rawStudents.find((s) => s.userId === currentUser.uid);
    if (existing) { setCurrentStudentId(existing.id); setStudentCheckDone(true); }
    else {
      const newId = "s_" + currentUser.uid.slice(0, 12);
      // only identity fields are written (merge) so an existing profile's counters/group are never overwritten
      setItem("students", newId, { id: newId, userId: currentUser.uid, email: currentUser.email || "", name: currentUser.name, avatar: "🎓" });
      setCurrentStudentId(newId);
      setStudentCheckDone(true);
    }
  }, [currentUser, rawStudents, studentsLoaded, studentCheckDone]);

  const currentStudent = students.find((s) => s.id === currentStudentId) || null;
  const currentGroup = groups.find((g) => g.id === currentStudent?.groupId) || null;
  const mentionNames = useMemo(() => ["Teacher", ...students.map((st) => st.name)].filter(Boolean), [students]);
  const isProblemOwner = () => role === "teacher";
  const visibleProblems = problems;
  const activeProblem = visibleProblems.find((p) => p.id === selectedProblemId) || visibleProblems[0] || problems[0];
  const studentsCanSeeEachOther = activeProblem?.peerResponsesVisible !== false;
  const canManageActiveProblem = role === "teacher" && isProblemOwner(activeProblem);

  /* ---------- problem expiry ---------- */
  const isProblemExpired = (prob) => {
    if (!prob?.deadline) return false;
    const ts = new Date(prob.deadline).getTime();
    return !Number.isNaN(ts) && ts <= Date.now();
  };
  const isActiveProblemExpired = isProblemExpired(activeProblem);
  const blockIfExpired = (problemId) => {
    const prob = problems.find((p) => p.id === problemId) || activeProblem;
    if (isProblemExpired(prob)) {
      showPopup("Problem Expired", "This problem has expired. No further activity is allowed.", "info");
      return true;
    }
    return false;
  };

  useEffect(() => {
    const deadline = activeProblem?.deadline;
    if (!deadline) { setTimeLeft("No Deadline"); return; }
    const tick = () => {
      const diff = new Date(deadline).getTime() - Date.now();
      if (Number.isNaN(diff)) { setTimeLeft("No Deadline"); return; }
      if (diff <= 0) { setTimeLeft("Expired"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff / 3600000) % 24);
      const m = Math.floor((diff / 60000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setTimeLeft(`${d > 0 ? d + "d " : ""}${h}h ${m}m ${s}s`);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activeProblem?.id, activeProblem?.deadline]);

  const leaderboardData = useMemo(() => [...students].map((s) => {
    const ideasCount = s.ideasCount || 0, upvotesGiven = s.upvotesGiven || 0, commentsCount = s.commentsCount || 0;
    const highRatedIdeas = ideas.filter((i) => i.studentId === s.id && (i.rating >= 4 || i.badge)).length;
    return { ...s, ideasCount, upvotesGiven, commentsCount, highRatedIdeas, score: (ideasCount * 10) + (highRatedIdeas * 15) + (upvotesGiven * 2) + ((s.streak || 0) * 5) };
  }).sort((a, b) => b.score - a.score), [students, ideas]);

  const participationData = useMemo(() => {
    const scored = students.map((s) => {
      const ideasCount = s.ideasCount || 0, commentsCount = s.commentsCount || 0, upvotesGiven = s.upvotesGiven || 0;
      return { ...s, ideasCount, commentsCount, upvotesGiven, pScore: ideasCount + commentsCount + upvotesGiven };
    });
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

  /* ---------- idea clustering (criteria documented in teacherExports.js > CLUSTERING_CRITERIA) ---------- */
  const clusteredIdeasByProblem = useMemo(() => {
    const result = {};
    problems.forEach((prob) => {
      const probIdeas = ideas.filter((i) => i.problemId === prob.id);
      const clusters = [];
      const used = new Set();
      probIdeas.forEach((seed) => {
        if (used.has(seed.id)) return;
        used.add(seed.id);
        const items = [seed];
        const sims = [];
        probIdeas.forEach((other) => {
          if (used.has(other.id)) return;
          const sim = textSimilarity(seed.content, other.content, seed.tag, other.tag);
          if (sim >= clusterThreshold) { items.push(other); sims.push(sim); used.add(other.id); }
        });
        const rated = items.filter((x) => x.rating > 0);
        clusters.push({
          id: `cluster_${prob.id}_${seed.id}`,
          seedId: seed.id,
          items,
          keywords: getSharedKeywords(items),
          avgSimilarity: sims.length ? sims.reduce((a, b) => a + b, 0) / sims.length : 0,
          avgRating: rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0,
          totalVotes: items.reduce((s, x) => s + (x.votes || 0), 0),
          topBadge: items.map((x) => x.badge).find(Boolean) || ""
        });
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
          similarTo: cluster.items.filter((o) => o.id !== idea.id).map((o) => ({ id: o.id, name: o.studentName, sim: textSimilarity(idea.content, o.content, idea.tag, o.tag) }))
        };
      });
    }));
    return map;
  }, [clusteredIdeasByProblem]);

  const totalSimilarClusters = useMemo(() => Object.values(clusteredIdeasByProblem).reduce((sum, cs) => sum + cs.filter((c) => c.items.length >= 2).length, 0), [clusteredIdeasByProblem]);

  /* ---------- notifications ---------- */
  const addNotification = (text, { audience = "all", studentId = null, teacherId = null } = {}) =>
    addItem("notifications", { text, time: nowTime(), audience, studentId, teacherId });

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
    setCurrentStudentId(""); setStudentCheckDone(false); setStudentsLoaded(false); setStudents([]);
    setStudentView("board"); setCurrentUser(fullUser); setRole(user.role); lsSet(LS_USER, fullUser);
  };
  const handleLogout = async () => {
    lsDel(LS_USER); lsDel(LS_UI);
    await logoutFirebaseUser();
    setCurrentStudentId(""); setStudentCheckDone(false); setStudentsLoaded(false); setStudents([]);
    setCurrentUser(null);
    window.location.hash = "";
  };

  // Class Discussion is a separate screen (tab) for students
  const openDiscussion = () => {
    setShowSidebar(false);
    setStudentView("discussion");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ---------- groups ---------- */
  const isInAnotherGroup = (student, exceptGroupId = null) => {
    if (!student?.groupId || student.groupId === exceptGroupId) return false;
    return groups.some((g) => g.id === student.groupId);
  };
  const warnAlreadyInGroup = () => showPopup("Group Notice", "This member is already part of another group.", "info");

  const handlePickMember = (student) => {
    const live = registeredStudents.find((s) => s.id === student.id);
    if (!live) return;
    if (isInAnotherGroup(live)) { warnAlreadyInGroup(); return; }
    setPendingMembers((prev) => (prev.some((m) => m.id === live.id) ? prev : [...prev, { id: live.id, name: live.name, avatar: live.avatar }]));
    setMemberSearchQuery("");
  };
  const handleRemovePending = (id) => setPendingMembers((prev) => prev.filter((m) => m.id !== id));

  // batch mein student ko group se jorna (naye account ka profile bhi yahin banta hai)
  const joinGroup = (batch, m, groupId) => {
    const { id, userId, email, name, avatar, isNew } = m;
    batch.set(doc(db, "students", id), isNew ? { id, userId, email, name, avatar, groupId } : { groupId }, { merge: true });
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name) { showPopup("Group Notice", "Please type a group name first.", "info"); return; }
    if (!currentStudent) { showPopup("Group Notice", "Your profile is still loading, please try again.", "info"); return; }
    if (groups.some((g) => (g.name || "").toLowerCase() === name.toLowerCase())) {
      showPopup("Group Notice", "A group with this name already exists.", "info");
      return;
    }
    const conflict = pendingMembers.find((m) => isInAnotherGroup(students.find((s) => s.id === m.id)));
    if (conflict) { warnAlreadyInGroup(); return; }

    try {
      const gid = "g_" + Date.now();
      const picked = pendingMembers.map((m) => registeredStudents.find((s) => s.id === m.id)).filter(Boolean);
      const memberIds = [currentStudentId, ...picked.map((m) => m.id)];
      // group aur members ek saath save hote hain (ya sab, ya kuch nahi)
      const batch = writeBatch(db);
      batch.set(doc(db, "groups", gid), { id: gid, v: 2, name, members: memberIds, createdAt: new Date() });
      joinGroup(batch, currentStudent, gid);
      picked.forEach((m) => joinGroup(batch, m, gid));
      await batch.commit();

      // leave the old group (best effort: old groups made by the previous code may not be updatable, that must not block creation)
      if (currentGroup) {
        try { await updateItem("groups", currentGroup.id, { members: arrayRemove(currentStudentId) }); }
        catch (err) { console.warn("Could not update old group:", err); }
      }
      setNewGroupName(""); setPendingMembers([]); setMemberSearchQuery("");
      showPopup("Group Created", `"${name}" created with ${memberIds.length} member${memberIds.length === 1 ? "" : "s"}.`, "info");
    } catch (err) {
      console.error("Create group failed:", err);
      showPopup("Group could not be created", err?.code === "permission-denied" ? "Firestore rules do not allow writing to 'groups'." : (err?.message || "Unknown error"), "info");
    }
  };

  // member = suggestion par click; baghair member ke = likha hua naam (Enter / Add button)
  const handleAddMemberToGroup = async (targetGroupId, member) => {
    const typed = (groupMemberInputs[targetGroupId] || "").trim().toLowerCase();
    let matched = member;
    if (!matched) {
      if (!typed) return;
      const found = registeredStudents.filter((s) => (s.name || "").toLowerCase().includes(typed));
      const exact = found.filter((s) => (s.name || "").toLowerCase() === typed);
      matched = exact.length === 1 ? exact[0] : found.length === 1 ? found[0] : null;
      if (!matched) {
        showPopup("Group Notice", found.length ? "More than one student matches. Please pick from the list." : "No student account found with this name. Ask them to sign up first.", "info");
        return;
      }
    }
    if (matched.groupId === targetGroupId) { showPopup("Group Notice", "This member is already in this group.", "info"); return; }
    if (isInAnotherGroup(matched)) { warnAlreadyInGroup(); return; }
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "groups", targetGroupId), { members: arrayUnion(matched.id) });
      joinGroup(batch, matched, targetGroupId);
      await batch.commit();
      setGroupMemberInputs((prev) => ({ ...prev, [targetGroupId]: "" }));
    } catch (err) {
      console.error("Add member failed:", err);
      showPopup("Member could not be added", err?.message || "Unknown error", "info");
    }
  };

  const handleRemoveMemberFromGroup = async (targetGroupId, studentId) => {
    // student sirf khud ko nikal sakta hai
    if (rawStudents.find((s) => s.id === studentId)?.userId !== currentUser?.uid) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "groups", targetGroupId), { members: arrayRemove(studentId) });
      batch.update(doc(db, "students", studentId), { groupId: "" });
      await batch.commit(); // aakhri member tha to upar wala effect group delete kar dega
    } catch (err) {
      console.error("Remove member failed:", err);
      showPopup("Member could not be removed", err?.message || "Unknown error", "info");
    }
  };

  const removeGroup = async (groupId) => {
    for (const s of rawStudents.filter((x) => x.groupId === groupId)) await updateItem("students", s.id, { groupId: "" });
    await deleteItem("groups", groupId);
  };
  const groupDeleteFailed = (err) => {
    console.error("Delete group failed:", err);
    showPopup("Group could not be deleted", err?.message || "Unknown error", "info");
  };
  const handleDeleteGroup = async (g) => {
    if (!confirm(`Delete group "${g.name}"?`)) return;
    try { await removeGroup(g.id); } catch (err) { groupDeleteFailed(err); }
  };
  const handleDeleteAllGroups = async () => {
    if (!confirm(`Delete ALL ${groups.length} groups? This cannot be undone.`)) return;
    try { for (const g of groups) await removeGroup(g.id); } catch (err) { groupDeleteFailed(err); }
  };

  const handleSendPrivateChat = async (e) => {
    e.preventDefault();
    if (!newChatText.trim() || !currentGroup || !currentStudent) return;
    await addItem("privateChats", { groupId: currentGroup.id, studentId: currentStudentId, sender: currentUser.name, text: newChatText, time: nowTime() });
    await updateItem("students", currentStudentId, activityPatch());
    await notifyMentions(newChatText, "in your group chat");
    setNewChatText("");
  };

  /* ---------- student activity (all blocked once the problem has expired) ---------- */
  const handleSendProblemComment = async (e) => {
    e.preventDefault();
    if (isActiveProblemExpired) { showPopup("Problem Expired", "This problem has expired.", "info"); return; }
    if (!newProbCommentText.trim() || !currentStudent || !activeProblem) return;
    await addItem("problemComments", { problemId: activeProblem.id, studentId: currentStudentId, studentName: currentUser.name, text: newProbCommentText, time: nowTime(), teacherReply: "", studentReplies: [] });
    await updateItem("students", currentStudentId, activityPatch());
    await addNotification(`❓ ${currentUser.name} asked a question`, { audience: "teacher" });
    setNewProbCommentText("");
  };

  const handleAddIdea = async () => {
    if (isActiveProblemExpired) { showPopup("Problem Expired", "This problem has expired.", "info"); return; }
    if (!newIdeaContent.trim() || !currentStudent || !activeProblem) return;
    await addItem("ideas", {
      problemId: activeProblem.id, groupId: currentGroup?.id || "", groupName: currentGroup?.name || "Independent",
      studentId: currentStudent.id, studentName: currentUser.name, content: newIdeaContent, color: newIdeaColor,
      tag: "General", votes: 0, votedBy: [], teacherReply: "", rating: 0, badge: "", visibleToStudents: true, teacherOnly: newIdeaVisibility === "teacher"
    });
    await updateItem("students", currentStudentId, activityPatch());
    showPopup("💡 New Idea Posted", `${currentUser.name}: "${newIdeaContent.slice(0, 60)}"`, "idea");
    setNewIdeaContent(""); setNewIdeaVisibility("class");
  };

  const handleUpvoteIdea = async (id) => {
    const idea = ideas.find((i) => i.id === id);
    if (!idea || !currentStudent) return;
    if (blockIfExpired(idea.problemId)) return;
    if ((idea.votedBy || []).includes(currentStudentId)) { showPopup("Already voted", "You have already voted for this idea.", "info"); return; }
    await updateItem("ideas", id, { votes: (idea.votes || 0) + 1, votedBy: [...(idea.votedBy || []), currentStudentId] });
    await updateItem("students", currentStudentId, activityPatch());
  };

  const handleAddIdeaComment = async (ideaId) => {
    const idea = ideas.find((i) => i.id === ideaId);
    const text = (newIdeaCommentMap[ideaId] || "").trim();
    if (!text || !idea) return;
    if (blockIfExpired(idea.problemId)) return;
    await updateItem("ideas", ideaId, { ideaComments: [...(idea.ideaComments || []), { id: "ic_" + Date.now(), studentId: currentStudentId, studentName: currentUser.name, text, time: nowTime() }] });
    if (currentStudent) await updateItem("students", currentStudentId, activityPatch());
    setNewIdeaCommentMap({ ...newIdeaCommentMap, [ideaId]: "" });
  };

  const handleToggleIdeaVisibility = (ideaId) => {
    const idea = ideas.find((i) => i.id === ideaId);
    if (idea) updateItem("ideas", ideaId, { visibleToStudents: idea.visibleToStudents === false });
  };
  const handleToggleTeacherOnly = (ideaId) => {
    const idea = ideas.find((i) => i.id === ideaId);
    if (!idea || blockIfExpired(idea.problemId)) return;
    updateItem("ideas", ideaId, { teacherOnly: !idea.teacherOnly });
  };
  const handleToggleStudentsVisibility = (probId) => {
    const prob = problems.find((p) => p.id === probId);
    if (prob) updateItem("problems", probId, { peerResponsesVisible: prob.peerResponsesVisible === false });
  };

  const handleSaveProblem = async (e) => {
    e.preventDefault();
    if (!teacherProblemTitle.trim()) return;
    if (editingProblem) {
      await updateItem("problems", editingProblem.id, { title: teacherProblemTitle, description: teacherProblemDesc, deadline: teacherProblemDeadline || "", peerResponsesVisible: teacherProblemPeerVisible, sharedWithTeachers: teacherProblemShared });
      setEditingProblem(null);
    } else {
      const id = "p_" + Date.now();
      // deadline = expiry date & time. Empty => problem never expires.
      await setItem("problems", id, { id, title: teacherProblemTitle, description: teacherProblemDesc || "", createdTime: nowTime(), deadline: teacherProblemDeadline || "", peerResponsesVisible: teacherProblemPeerVisible, sharedWithTeachers: teacherProblemShared, teacherId: currentUser.uid, teacherName: currentUser.name });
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
    // document id is always the idea id; setItem(merge) works for both "assign" and "update"
    // (the old code wrote a different `id` field, so updateItem later pointed to a missing document)
    await setItem("developments", developIdea.id, { id: developIdea.id, ...payload });
    setDevelopIdea(null);
  };
  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnouncementTitle.trim() || !newAnnouncementText.trim()) return;
    await addItem("announcements", { title: newAnnouncementTitle, content: newAnnouncementText, time: nowTime() });
    setNewAnnouncementTitle(""); setNewAnnouncementText("");
  };
  const handleReplyToIdea = async (ideaId) => { if (replyTextMap[ideaId]?.trim()) { await updateItem("ideas", ideaId, { teacherReply: replyTextMap[ideaId] }); setReplyTextMap({ ...replyTextMap, [ideaId]: "" }); } };
  const handleReplyToComment = async (commentId) => { if (replyTextMap[commentId]?.trim()) { await updateItem("problemComments", commentId, { teacherReply: replyTextMap[commentId] }); setReplyTextMap({ ...replyTextMap, [commentId]: "" }); } };
  const handleStudentReplyToComment = async (commentId) => {
    const t = (newStudentReplyMap[commentId] || "").trim();
    const pc = problemComments.find((c) => c.id === commentId);
    if (!t || !pc) return;
    if (blockIfExpired(pc.problemId)) return;
    await updateItem("problemComments", commentId, { studentReplies: [...(pc.studentReplies || []), { id: "scr_" + Date.now(), studentId: currentStudentId, studentName: currentUser.name, text: t, time: nowTime() }] });
    setNewStudentReplyMap({ ...newStudentReplyMap, [commentId]: "" });
  };
  const handleEditChat = async (id, text) => { await updateItem("privateChats", id, { text: text.trim(), edited: true }); setEditing(null); };
  const handleDeleteChat = async (chat) => { if (confirm("Delete this message?")) await deleteItem("privateChats", chat.id); };
  const handleEditIdeaComment = async (idea, cid, text) => { if (blockIfExpired(idea.problemId)) return; await updateItem("ideas", idea.id, { ideaComments: (idea.ideaComments || []).map((c) => c.id === cid ? { ...c, text: text.trim(), edited: true } : c) }); setEditing(null); };
  const handleDeleteIdeaComment = async (idea, c) => { if (blockIfExpired(idea.problemId)) return; if (confirm("Delete this comment?")) await updateItem("ideas", idea.id, { ideaComments: (idea.ideaComments || []).filter((x) => x.id !== c.id) }); };
  const handleEditQuestion = async (pc, text) => { if (blockIfExpired(pc.problemId)) return; await updateItem("problemComments", pc.id, { text: text.trim(), edited: true }); setEditing(null); };
  const handleDeleteQuestion = async (pc) => { if (blockIfExpired(pc.problemId)) return; if (confirm("Delete this question?")) await deleteItem("problemComments", pc.id); };
  const handleEditStudentReply = async (pc, rid, text) => { if (blockIfExpired(pc.problemId)) return; await updateItem("problemComments", pc.id, { studentReplies: (pc.studentReplies || []).map((r) => r.id === rid ? { ...r, text: text.trim(), edited: true } : r) }); setEditing(null); };
  const handleDeleteStudentReply = async (pc, sr) => { if (blockIfExpired(pc.problemId)) return; if (confirm("Delete this reply?")) await updateItem("problemComments", pc.id, { studentReplies: (pc.studentReplies || []).filter((r) => r.id !== sr.id) }); };
  const handleDeleteIdea = async (idea) => { if (idea.studentId !== currentStudentId || blockIfExpired(idea.problemId)) return; if (confirm("Delete this post?")) await deleteItem("ideas", idea.id); };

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

  if (hash === "#feedback") return <FeedbackPage />; // QR page, login ke baghair
  if (!authReady) return <div className="app-shell min-h-screen flex items-center justify-center text-sm">Loading…</div>;
  if (!currentUser) {
    if (hash === "#login" || hash === "#signup") return <Login key={hash} initialMode={hash === "#signup" ? "signup" : "signin"} onLogin={handleLogin} theme={theme} setTheme={setTheme} />;
    return <LandingPage theme={theme} setTheme={setTheme} />;
  }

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
    showSidebar, setShowSidebar, leaderboardData, currentStudentId, developments, ideas, problems,
    DEVELOPMENT_STAGES, groups, students, registeredStudents, currentGroup, handleRemoveMemberFromGroup, handleDeleteGroup, handleDeleteAllGroups,
    groupMemberInputs, setGroupMemberInputs, handleAddMemberToGroup, newGroupName, setNewGroupName,
    handleCreateGroup, pendingMembers, handlePickMember, handleRemovePending, privateChats, currentStudent, editing, setEditing, mentionNames,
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
    handleCreateAnnouncement, selectedStudentForAnalytics, setSelectedStudentForAnalytics,
    queryProblem: visibleProblems.find((p) => p.id === queryProblemId) || null,
    clusterSearch, setClusterSearch, clusterFilter, setClusterFilter, setExpandedClusters,
    clusterSort, setClusterSort, clusterThreshold, setClusterThreshold, CLUSTER_COLORS,
    expandedClusters, toggleCluster, handleBulkRateCluster, handleBulkBadgeCluster,
    handleToggleIdeaVisibility, handleOpenDevelop, handleRateIdea, handleSetBadge,
    replyTextMap, setReplyTextMap, handleReplyToIdea, handleReplyToComment, problemComments,
    studentSearch, setStudentSearch, memberSearchQuery, setMemberSearchQuery,
    isActiveProblemExpired, isProblemExpired, openDiscussion, studentView, setStudentView, theme, setTheme
  };

  return (
    <div className="app-shell min-h-screen flex flex-col font-sans break-words [overflow-x:clip]">
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80 max-w-[90vw]">
        {popups.map((p) => (
          <div key={p.id} className="rounded-xl shadow-xl border p-3.5 flex items-start gap-3 bg-slate-900 border-slate-700 text-slate-50">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5" />
            <div className="flex-1 min-w-0"><p className="text-xs font-bold">{p.title}</p><p className="text-[11px] opacity-90">{p.message}</p></div>
            <button onClick={() => setPopups((prev) => prev.filter((x) => x.id !== p.id))}><X className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>

      {showSidebar && <div className={`fixed inset-0 bg-slate-900/50 z-[55] ${role === "teacher" ? "" : "lg:hidden"}`} onClick={() => setShowSidebar(false)} />}

      <header className="bg-slate-900 text-white border-b border-slate-800 shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={() => setShowSidebar(true)} aria-label="Open menu" className={`${role === "teacher" ? "" : "lg:hidden"} p-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700`}><Menu className="w-5 h-5" /></button>
            <div>
              <h1 className="font-extrabold text-base sm:text-lg leading-tight">Class<span className="text-orange-500">Brainstorm</span></h1>
              <p className="hidden sm:block text-xs text-slate-400">Share ideas together</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5 rounded-xl border bg-slate-800 border-slate-700">
              {role === "teacher" ? <><Shield className="w-4 h-4 text-emerald-400" /> Teacher View</> : <><Users className="w-4 h-4 text-indigo-300" /> Student View</>}
            </span>
            {role === "student" && (
              <button type="button" onClick={openDiscussion} className={`p-2 rounded-lg border flex items-center gap-1 text-xs font-semibold ${studentView === "discussion" ? "bg-indigo-600 border-indigo-500" : "bg-slate-800 hover:bg-slate-700 border-slate-700"}`} title="Class Discussion">
                <MessagesSquare className="w-4 h-4 text-indigo-300" />
                <span className="hidden md:inline">Discussion</span>
              </button>
            )}
            <button type="button" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700" title="Toggle Light/Dark Mode">
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-300" />}
            </button>
            <div className="relative">
              <button onClick={() => setShowNotifDropdown(!showNotifDropdown)} className="p-2 bg-slate-800 rounded-lg border border-slate-700 relative"><Bell className="w-4 h-4" /></button>
              {showNotifDropdown && (
                <div className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                  {visibleNotifications.length === 0 && <div className="p-3 text-xs muted">No notifications yet</div>}
                  {visibleNotifications.map((n) => <div key={n.id} className="p-2.5 text-xs">{n.text}</div>)}
                </div>
              )}
            </div>
            <button onClick={handleLogout} className="p-2 bg-slate-800 hover:bg-red-900/40 text-slate-300 hover:text-red-400 rounded-lg border border-slate-700"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>
      </header>

      {announcements.length > 0 && (
        <div className="bg-indigo-900 text-indigo-100 border-b border-indigo-800 text-xs">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-3">
            <Megaphone className="w-4 h-4 text-indigo-300 flex-shrink-0" />
            <div className="flex-1 truncate"><span className="font-bold mr-2">[{announcements[0].title}]:</span><span>{announcements[0].content}</span></div>
          </div>
        </div>
      )}

      {role === "student" && currentStudent && <StudentDashboard {...sharedProps} />}
      {role === "student" && !currentStudent && <div className="flex-1 flex items-center justify-center text-sm muted">Setting up your profile…</div>}
      {role === "teacher" && <TeacherDashboard {...sharedProps} />}

      {showTeacherModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-[70]">
          <div className="card max-w-md w-full sm:p-6 shadow-xl">
            <h3 className="text-base font-bold mb-4">{editingProblem ? "Edit Problem" : "New Problem"}</h3>
            <form onSubmit={handleSaveProblem} className="space-y-3">
              <input type="text" required placeholder="Problem Title" value={teacherProblemTitle} onChange={(e) => setTeacherProblemTitle(e.target.value)} className="field w-full text-xs px-3 py-2" />
              <textarea rows="3" placeholder="Description" value={teacherProblemDesc} onChange={(e) => setTeacherProblemDesc(e.target.value)} className="field w-full text-xs px-3 py-2" />
              <div>
                <label className="block text-[11px] font-bold mb-1">⏳ Expiry date &amp; time</label>
                <div className="flex gap-2">
                  <input type="datetime-local" value={teacherProblemDeadline} onChange={(e) => setTeacherProblemDeadline(e.target.value)} className="field flex-1 text-xs px-3 py-2" />
                  {teacherProblemDeadline && <button type="button" onClick={() => setTeacherProblemDeadline("")} className="px-3 text-[11px] font-bold rounded-lg bg-slate-200 dark:bg-slate-700">Clear</button>}
                </div>
                <p className="text-[10px] muted mt-1">After this time students still see the problem but it shows “This problem has expired” and all student activity is disabled. Leave empty for no expiry.</p>
              </div>
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={teacherProblemPeerVisible} onChange={(e) => setTeacherProblemPeerVisible(e.target.checked)} /> Students can see each other</label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowTeacherModal(false)} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {developIdea && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-[70]">
          <div className="card max-w-lg w-full sm:p-6 shadow-xl">
            <h3 className="text-base font-bold mb-3 flex items-center gap-2"><Rocket className="w-4 h-4 text-indigo-600" /> Assign Task</h3>
            <form onSubmit={handleSaveDevelopment} className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {DEVELOPMENT_STAGES.map((s) => <button key={s.key} type="button" onClick={() => setDevStage(s.key)} className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${devStage === s.key ? "ring-2 ring-indigo-400 " + s.cls : "bg-white dark:bg-slate-800"}`}>{s.emoji} {s.label}</button>)}
              </div>
              <select value={devGroupId} onChange={(e) => setDevGroupId(e.target.value)} className="field w-full text-xs px-3 py-2">
                <option value="">— No group / whole class —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <textarea rows="3" value={devNote} onChange={(e) => setDevNote(e.target.value)} placeholder="Next step..." className="field w-full text-xs px-3 py-2" />
              <input type="datetime-local" value={devDeadline} onChange={(e) => setDevDeadline(e.target.value)} className="field w-full text-xs px-3 py-2" />
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={devVisibleToOthers} onChange={(e) => setDevVisibleToOthers(e.target.checked)} /> Visible to other students</label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDevelopIdea(null)} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 rounded-lg text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">Assign Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAISummary && aiSummary && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-[70]">
          <div className="card max-w-2xl w-full sm:p-6 shadow-2xl max-h-[85vh] overflow-y-auto text-xs space-y-3">
            <div className="flex justify-between items-center pb-2 border-b"><span className="font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2"><Sparkles className="w-4 h-4" /> AI Summary</span><button onClick={() => setShowAISummary(false)}><X className="w-4 h-4" /></button></div>
            <p className="font-bold">{aiSummary.problemTitle} — {aiSummary.totalIdeas} ideas, {aiSummary.totalVotes} votes</p>
            {aiSummary.topThemes.length === 0 && <p className="muted">Not enough ideas yet to find common themes.</p>}
            {aiSummary.topThemes.map((t) => <div key={t.tag} className="flex justify-between"><span>{t.tag}</span><span>{t.count} ({t.pct}%)</span></div>)}
          </div>
        </div>
      )}
    </div>
  );
}