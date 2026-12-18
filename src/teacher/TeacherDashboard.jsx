import React from "react";
import { Activity, Trophy, Flame, Users, Sparkles, Download, FileText, Plus, Eye, Lock, Rocket, TrendingUp, HelpCircle, Globe, Megaphone, UserCheck, X } from "lucide-react";
import ProblemManager from "./ProblemManager";
import AssignmentTasks from "./AssignmentTasks";
import IdeaReview from "./IdeaReview";

export default function TeacherDashboard(p) {
  return (
    <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto grid grid-cols-12 gap-4 sm:gap-6">
      <aside className={`fixed inset-y-0 left-0 z-[60] w-[88%] max-w-sm overflow-y-auto overscroll-contain bg-slate-100 p-3 shadow-2xl transition-transform duration-300 ${p.showSidebar ? "translate-x-0" : "-translate-x-full"} lg:static lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none lg:col-span-4 col-span-12 min-w-0 flex flex-col gap-4 sm:gap-5`}>
        <div className="lg:hidden flex items-center justify-between pb-2 border-b border-slate-300">
          <span className="font-extrabold text-sm text-slate-800">Class<span className="text-orange-500">Brainstorm</span> • Menu</span>
          <button onClick={() => p.setShowSidebar(false)} className="p-1.5 rounded-lg bg-white border"><X className="w-4 h-4" /></button>
        </div>

        <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-md">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-emerald-400" /> Live Group Contribution Metrics</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {p.groups.map((g) => (
              <div key={g.id} className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <span className="font-bold text-sm text-slate-200">{g.name}</span>
                <div className="text-2xl font-black text-indigo-400 my-1">{p.ideas.filter((i) => i.groupId === g.id).length} Ideas</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-slate-900 rounded-2xl p-4 border border-amber-300 shadow-sm">
          <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-1.5"><Trophy className="w-4 h-4 text-amber-600" /> Top 5 Students</h3>
          <div className="space-y-2">
            {p.leaderboardData.slice(0, 5).map((st, rank) => (
              <div key={st.id} className="flex items-center justify-between p-2 rounded-xl border text-xs bg-white">
                <span className="truncate font-medium">{rank + 1}. {st.avatar} {st.name}</span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-600"><Flame className="w-3 h-3 fill-orange-500" /> {st.streak || 0}d</span>
              </div>
            ))}
          </div>
        </div>

        <ProblemManager {...p} />

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2"><Users className="w-4 h-4 text-indigo-600" /> Group Members</h3>
          <div className="space-y-3 max-h-[320px] overflow-y-auto">
            {p.groups.map((g) => (
              <div key={g.id} className="p-3 rounded-xl border bg-slate-50">
                <div className="text-xs font-bold mb-2">{g.name}</div>
                {p.participationData.filter((s) => s.groupId === g.id).map((m) => (
                  <div key={m.id} className="flex justify-between text-xs py-0.5">
                    <span>{m.avatar} {m.name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${m.status.cls}`}>{m.status.emoji} {m.status.label}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </aside>

      <section className="col-span-12 lg:col-span-8 min-w-0 flex flex-col gap-4 sm:gap-5">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Instructor Dashboard</span>
            <h2 className="text-lg font-bold text-slate-900 mt-1">Hi {p.currentUser?.name || "Teacher"} — Class Overview</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button onClick={p.handleGenerateAISummary} disabled={p.generatingSummary} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> AI Summary</button>
            <button onClick={p.handleExportExcel} className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><Download className="w-4 h-4" /> Export Excel</button>
            <button onClick={p.handleExportReport} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><FileText className="w-4 h-4" /> Export PDF</button>
            <button onClick={() => { p.setEditingProblem(null); p.setTeacherProblemTitle(""); p.setTeacherProblemDesc(""); p.setTeacherProblemDeadline(""); p.setTeacherProblemPeerVisible(true); p.setTeacherProblemShared(false); p.setShowTeacherModal(true); }} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Create Problem</button>
          </div>
        </div>

        {p.activeProblem && (
          <div className={`rounded-2xl p-4 border shadow-sm flex flex-wrap items-center justify-between gap-3 ${p.studentsCanSeeEachOther ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-300"}`}>
            <p className="text-xs font-bold text-slate-800">{p.studentsCanSeeEachOther ? "👁️ Visible to students" : "🙈 Hidden from students"} — <strong>{p.activeProblem.title}</strong></p>
            {p.canManageActiveProblem && (
              <button onClick={() => p.handleToggleStudentsVisibility(p.activeProblem.id)} className="text-xs font-bold px-4 py-2 rounded-xl bg-slate-900 text-white flex items-center gap-1.5">
                {p.studentsCanSeeEachOther ? <><Lock className="w-4 h-4" /> Hide</> : <><Eye className="w-4 h-4" /> Show</>}
              </button>
            )}
          </div>
        )}

        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-1.5">
          {[
            { k: "dashboard", l: "Dashboard", Icon: Activity },
            { k: "pipeline", l: "Assigned Tasks", Icon: Rocket },
            { k: "performance", l: "Participation", Icon: TrendingUp },
            { k: "queries", l: "Review & Questions", Icon: HelpCircle }
          ].map(({ k, l, Icon }) => (
            <button key={k} onClick={() => { p.setTeacherTab(k); if (k === "queries") p.setQueryProblemId(""); }} className={`flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${p.teacherTab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon className="w-4 h-4" /> {l}
            </button>
          ))}
        </div>

        {p.teacherTab === "dashboard" && (
          <>
            <div className="bg-slate-200/80 rounded-2xl p-3 sm:p-6 border border-slate-300 shadow-inner flex flex-col gap-3">
              <div className="flex items-center gap-2 bg-white/90 px-4 py-2 rounded-xl border">
                <Globe className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold text-slate-700">Class Canvas ({p.displayedIdeas.length} ideas)</span>
              </div>
              <div ref={p.canvasRef} className="relative dot-grid-bg rounded-xl border bg-slate-100/60 overflow-auto p-4" style={{ height: 320 }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {p.displayedIdeas.map((idea) => (
                    <div key={idea.id} className={`p-3 rounded-xl border shadow-sm ${idea.color}`}>
                      <p className="text-xs font-bold border-b border-black/10 pb-1 mb-1">{idea.studentName} ({idea.groupName})</p>
                      <p className="text-xs">{idea.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2"><Megaphone className="w-4 h-4 text-indigo-600" /> Add Announcement</h3>
              <form onSubmit={p.handleCreateAnnouncement} className="flex flex-col md:flex-row gap-3">
                <input type="text" placeholder="Title..." value={p.newAnnouncementTitle} onChange={(e) => p.setNewAnnouncementTitle(e.target.value)} className="w-full md:w-1/3 text-xs px-3 py-2 border rounded-lg" />
                <input type="text" placeholder="Content..." value={p.newAnnouncementText} onChange={(e) => p.setNewAnnouncementText(e.target.value)} className="flex-1 text-xs px-3 py-2 border rounded-lg" />
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-semibold">Post Announcement</button>
              </form>
            </div>
          </>
        )}

        {p.teacherTab === "pipeline" && <AssignmentTasks {...p} />}

        {p.teacherTab === "performance" && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2"><UserCheck className="w-4 h-4 text-indigo-600" /> Student Activity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {p.students.map((std) => (
                <div key={std.id} onClick={() => p.setSelectedStudentForAnalytics(std)} className="p-4 bg-slate-50 rounded-xl border text-xs space-y-1">
                  <div className="flex justify-between font-bold"><span>{std.avatar} {std.name}</span><span className="text-emerald-700">{std.lastActive}</span></div>
                  <div className="flex justify-between"><span>Ideas</span><b>{std.ideasCount}</b></div>
                  <div className="flex justify-between"><span>Comments</span><b>{std.commentsCount}</b></div>
                  <div className="flex justify-between"><span>Streak</span><b>{std.streak || 0}d</b></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {p.teacherTab === "queries" && <IdeaReview {...p} />}
      </section>
    </main>
  );
}
