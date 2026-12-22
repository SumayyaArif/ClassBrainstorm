import React from "react";
import { Activity, Trophy, Flame, Users, Sparkles, Download, FileText, Plus, Eye, Lock, Rocket, TrendingUp, HelpCircle, Globe, Megaphone, UserCheck, X, Search, AlertTriangle } from "lucide-react";
import ProblemManager from "./ProblemManager";
import AssignmentTasks from "./AssignmentTasks";
import IdeaReview from "./IdeaReview";

const timeAgo = (ts) => {
  if (!ts) return "No activity yet";
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
const TEACHER_TABS = [
  { k: "dashboard", l: "Dashboard", Icon: Activity },
  { k: "problems", l: "Show Problems", Icon: FileText },
  { k: "groups", l: "Groups", Icon: Users },
  { k: "questions", l: "Student Questions", Icon: HelpCircle },
  { k: "pipeline", l: "Assigned Tasks", Icon: Rocket },
  { k: "performance", l: "Participation", Icon: TrendingUp },
  { k: "queries", l: "Review & Questions", Icon: HelpCircle }
];
const createdSecs = (i) => i.createdAt?.seconds || 0;

export default function TeacherDashboard(p) {
  /* ---------- Student Activity: search + details ---------- */
  const q = (p.studentSearch || "").trim().toLowerCase();
  const filteredStudents = p.participationData.filter((std) => !q || (std.name || "").toLowerCase().includes(q));
  const selected = p.selectedStudentForAnalytics ? p.participationData.find((s) => s.id === p.selectedStudentForAnalytics.id) : null;
  // a clicked student, or — when the search matches exactly one student — that student automatically
  const detail = selected || (q && filteredStudents.length === 1 ? filteredStudents[0] : null);
  const ideasOf = (id) => p.ideas.filter((i) => i.studentId === id).sort((a, b) => createdSecs(b) - createdSecs(a));
  const problemTitle = (id) => p.problems.find((x) => x.id === id)?.title || "—";
  const expired = p.activeProblem && p.isProblemExpired(p.activeProblem);

  const top5 = (
    <div className="leader-card">
          <h3 className="leader-title font-bold text-sm mb-3 flex items-center gap-1.5"><Trophy className="w-4 h-4 text-amber-600" /> Top 5 Students</h3>
          <div className="space-y-2">
            {p.leaderboardData.slice(0, 5).map((st, rank) => (
              <div key={st.id} className="leader-row">
                <span className="truncate font-medium">{rank + 1}. {st.avatar} {st.name}</span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-600"><Flame className="w-3 h-3 fill-orange-500" /> {st.streak || 0}d</span>
              </div>
            ))}
          </div>
        </div>
  );

  return (
    <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto grid grid-cols-12 gap-4 sm:gap-6">
      <aside className={`side-drawer ${p.showSidebar ? "open" : ""}`} aria-label="Teacher menu" aria-hidden={!p.showSidebar}>
        <div className="flex items-center justify-between pb-2 border-b">
          <span className="font-extrabold text-sm">Class<span className="text-orange-500">Brainstorm</span> • Menu</span>
          <button onClick={() => p.setShowSidebar(false)} aria-label="Close menu" className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border"><X className="w-4 h-4" /></button>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Sections">
          {TEACHER_TABS.map(({ k, l, Icon }) => (
            <button key={k} onClick={() => { p.setTeacherTab(k); p.setShowSidebar(false); if (k === "queries") p.setQueryProblemId(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`nav-item ${p.teacherTab === k ? "active" : ""}`} aria-current={p.teacherTab === k ? "page" : undefined}>
              <Icon className="w-4 h-4 shrink-0" /> {l}
            </button>
          ))}
        </nav>

        <div className="lg:hidden">
          {top5}
        </div>
      </aside>

      {/* Top 5 Students stays in the left column (inside the menu on phones) */}
      <aside className="hidden lg:flex lg:col-span-4 min-w-0 flex-col gap-5 self-start">
        {top5}
      </aside>

      <section className="col-span-12 lg:col-span-8 min-w-0 flex flex-col gap-4 sm:gap-5">
        <div className="card flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/40 px-2 py-0.5 rounded">Instructor Dashboard</span>
            <h2 className="text-lg font-bold mt-1">Hi {p.currentUser?.name || "Teacher"} — Class Overview</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button onClick={p.handleGenerateAISummary} disabled={p.generatingSummary} className="bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> AI Summary</button>
            <button onClick={p.handleExportExcel} className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><Download className="w-4 h-4" /> Export Excel</button>
            <button onClick={p.handleExportReport} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><FileText className="w-4 h-4" /> Export PDF</button>
            <button onClick={() => { p.setEditingProblem(null); p.setTeacherProblemTitle(""); p.setTeacherProblemDesc(""); p.setTeacherProblemDeadline(""); p.setTeacherProblemPeerVisible(true); p.setTeacherProblemShared(false); p.setShowTeacherModal(true); }} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Create Problem</button>
          </div>
        </div>

        {p.activeProblem && (
          <div className={`banner flex flex-wrap items-center justify-between gap-3 ${p.studentsCanSeeEachOther ? "banner-ok" : "banner-warn"}`}>
            <p className="text-xs font-bold flex items-center gap-2 flex-wrap">
              <span>{p.studentsCanSeeEachOther ? "👁️ Visible to students" : "🙈 Hidden from students"} — <strong>{p.activeProblem.title}</strong></span>
              {expired && <span className="text-[10px] text-white bg-red-600 px-2 py-0.5 rounded-full flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Expired</span>}
              {!expired && p.activeProblem.deadline && <span className="text-[10px] font-semibold text-red-600 dark:text-red-300">⏳ {p.timeLeft}</span>}
            </p>
            {p.canManageActiveProblem && (
              <button onClick={() => p.handleToggleStudentsVisibility(p.activeProblem.id)} className="text-xs font-bold px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white flex items-center gap-1.5">
                {p.studentsCanSeeEachOther ? <><Lock className="w-4 h-4" /> Hide</> : <><Eye className="w-4 h-4" /> Show</>}
              </button>
            )}
          </div>
        )}

        {p.teacherTab === "dashboard" && (
          <>
            <div className="bg-slate-200/80 dark:bg-slate-900/60 rounded-2xl p-3 sm:p-6 border border-slate-300 dark:border-slate-800 shadow-inner flex flex-col gap-3">
              <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-800 px-4 py-2 rounded-xl border dark:border-slate-700">
                <Globe className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold">Class Canvas ({p.displayedIdeas.length} ideas)</span>
              </div>
              <div ref={p.canvasRef} className="relative dot-grid-bg rounded-xl border bg-slate-100/60 dark:bg-slate-950/60 overflow-auto p-4" style={{ height: 320 }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {p.displayedIdeas.map((idea) => (
                    <div key={idea.id} className={`idea-note p-3 rounded-xl border shadow-sm ${idea.color}`}>
                      <p className="text-xs font-bold border-b border-black/10 pb-1 mb-1">{idea.studentName} ({idea.groupName})</p>
                      <p className="text-xs">{idea.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Megaphone className="w-4 h-4 text-indigo-600" /> Add Announcement</h3>
              <form onSubmit={p.handleCreateAnnouncement} className="flex flex-col md:flex-row gap-3">
                <input type="text" placeholder="Title..." value={p.newAnnouncementTitle} onChange={(e) => p.setNewAnnouncementTitle(e.target.value)} className="field w-full md:w-1/3 text-xs px-3 py-2" />
                <input type="text" placeholder="Content..." value={p.newAnnouncementText} onChange={(e) => p.setNewAnnouncementText(e.target.value)} className="field flex-1 text-xs px-3 py-2" />
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-semibold">Post Announcement</button>
              </form>
            </div>
          </>
        )}

        {p.teacherTab === "problems" && <ProblemManager {...p} />}

        {p.teacherTab === "groups" && (
          <div className="card sm:p-6">
            <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Users className="w-4 h-4 text-indigo-600" /> Group Members <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/50 px-2 py-0.5 rounded-full ml-auto">{p.groups.length} group{p.groups.length === 1 ? "" : "s"}</span></h3>
            {p.groups.length === 0 && <p className="text-xs muted">No groups yet.</p>}
            {p.groups.length > 0 && <button type="button" onClick={p.handleDeleteAllGroups} className="mb-3 bg-red-600 text-white text-xs font-semibold px-3 py-2 rounded-lg">Delete all groups</button>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {p.groups.map((g) => (
                <div key={g.id} className="subcard p-3">
                  <div className="flex justify-between gap-2 text-xs font-bold mb-2"><span>{g.name}</span><button type="button" onClick={() => p.handleDeleteGroup(g)} className="text-red-600">Delete</button></div>
                  {p.participationData.filter((s) => s.groupId === g.id).map((m) => (
                    <div key={m.id} className="flex justify-between text-xs py-0.5 gap-2">
                      <span className="truncate">{m.avatar} {m.name}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${m.status.cls}`}>{m.status.emoji} {m.status.label}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {p.teacherTab === "questions" && (
          <div className="card sm:p-6 space-y-5">
            <h3 className="font-bold text-sm flex items-center gap-2"><HelpCircle className="w-4 h-4 text-indigo-600" /> Student Questions ({p.problemComments.length})</h3>
            {p.problemComments.length === 0 && <p className="text-xs muted">No questions yet.</p>}
            {p.visibleProblems.map((prob, idx) => {
              const qs = p.problemComments.filter((pc) => pc.problemId === prob.id);
              if (!qs.length) return null;
              return (
                <div key={prob.id}>
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-indigo-100 dark:border-indigo-900">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white">Problem {idx + 1}</span>
                    <h4 className="font-bold text-sm truncate">{prob.title}</h4>
                    <span className="text-[10px] muted ml-auto shrink-0">{qs.length} question{qs.length === 1 ? "" : "s"}</span>
                  </div>
                  <div className="space-y-3">
                    {qs.map((pc) => (
                      <div key={pc.id} className="p-3 rounded-xl bg-indigo-50/60 dark:bg-slate-800 border text-xs space-y-2">
                        <div className="flex justify-between"><span className="font-bold text-indigo-950 dark:text-indigo-200">{pc.studentName}</span><span className="text-[10px] text-slate-400">{pc.time}</span></div>
                        <p>{pc.text}</p>
                        {pc.teacherReply && <p className="text-[11px] text-emerald-700 dark:text-emerald-300"><b>Your reply:</b> {pc.teacherReply}</p>}
                        <div className="flex gap-1">
                          <p.MentionInput placeholder="Reply to student..." value={p.replyTextMap[pc.id] || ""} onChange={(v) => p.setReplyTextMap({ ...p.replyTextMap, [pc.id]: v })} names={p.mentionNames} onEnter={() => p.handleReplyToComment(pc.id)} className="text-[11px] px-2 py-1" />
                          <button onClick={() => p.handleReplyToComment(pc.id)} className="bg-indigo-600 text-white text-[11px] px-2 py-1 rounded">Reply</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {p.teacherTab === "pipeline" && <AssignmentTasks {...p} />}

        {p.teacherTab === "performance" && (
          <div className="card sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-bold text-sm flex items-center gap-2"><UserCheck className="w-4 h-4 text-indigo-600" /> Student Activity</h3>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={p.studentSearch || ""}
                  onChange={(e) => { p.setStudentSearch(e.target.value); p.setSelectedStudentForAnalytics(null); }}
                  placeholder="Search student by name..."
                  className="field w-full text-xs pl-8 pr-8 py-2 rounded-xl"
                />
                {p.studentSearch && <button onClick={() => { p.setStudentSearch(""); p.setSelectedStudentForAnalytics(null); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X className="w-3.5 h-3.5" /></button>}
              </div>
            </div>

            {q && <p className="text-[11px] muted">{filteredStudents.length} student{filteredStudents.length === 1 ? "" : "s"} found for “{p.studentSearch}”</p>}

            {detail && (
              <div className="rounded-2xl border-2 border-indigo-300 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm">{detail.avatar} {detail.name}</h4>
                    <p className="text-[11px] muted">Group: {p.groups.find((g) => g.id === detail.groupId)?.name || "Not in a group"} • Last active: {timeAgo(detail.lastActiveAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${detail.status.cls}`}>{detail.status.emoji} {detail.status.label}</span>
                    {selected && <button onClick={() => p.setSelectedStudentForAnalytics(null)} className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700"><X className="w-4 h-4" /></button>}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                  {[
                    ["Ideas", detail.ideasCount],
                    ["Comments", detail.commentsCount],
                    ["Votes given", detail.upvotesGiven],
                    ["Streak", `${detail.streak || 0}d`]
                  ].map(([l, v]) => (
                    <div key={l} className="bg-white dark:bg-slate-900 border rounded-xl py-2"><div className="text-base font-black text-indigo-600 dark:text-indigo-300">{v}</div><div className="text-[10px] muted">{l}</div></div>
                  ))}
                </div>
                <div>
                  <h5 className="text-[11px] font-bold uppercase muted mb-1.5">Ideas posted ({ideasOf(detail.id).length}) • Questions asked ({p.problemComments.filter((c) => c.studentId === detail.id).length})</h5>
                  <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                    {ideasOf(detail.id).length === 0 && <p className="text-xs muted">No ideas posted yet.</p>}
                    {ideasOf(detail.id).map((i) => (
                      <div key={i.id} className="bg-white dark:bg-slate-900 border rounded-lg px-3 py-2 text-xs">
                        <p>{i.content}</p>
                        <p className="text-[10px] muted mt-1">📌 {problemTitle(i.problemId)} • 👍 {i.votes || 0}{i.rating > 0 ? ` • ${"★".repeat(i.rating)}` : ""}{i.badge ? ` • ${i.badge}` : ""}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {filteredStudents.length === 0 ? (
              <p className="text-xs muted">No student matches “{p.studentSearch}”.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredStudents.map((std) => {
                  const stdIdeas = ideasOf(std.id);
                  const isSel = detail?.id === std.id;
                  return (
                    <div key={std.id} onClick={() => p.setSelectedStudentForAnalytics(std)} className={`subcard p-4 text-xs space-y-1.5 cursor-pointer hover:border-indigo-400 ${isSel ? "!border-indigo-500 ring-1 ring-indigo-500" : ""}`}>
                      <div className="flex justify-between font-bold gap-2"><span className="truncate">{std.avatar} {std.name}</span><span className="text-emerald-700 dark:text-emerald-400 shrink-0">{timeAgo(std.lastActiveAt)}</span></div>
                      <div className="flex justify-between"><span>Ideas</span><b>{std.ideasCount}</b></div>
                      <div className="flex justify-between"><span>Comments</span><b>{std.commentsCount}</b></div>
                      <div className="flex justify-between"><span>Streak</span><b>{std.streak || 0}d</b></div>
                      <p className="text-[11px] muted pt-1 border-t truncate">Latest: {stdIdeas[0]?.content || "No ideas posted yet"}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {p.teacherTab === "queries" && <IdeaReview {...p} />}
      </section>
    </main>
  );
}