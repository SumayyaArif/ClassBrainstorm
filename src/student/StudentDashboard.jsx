import React from "react";
import { Trophy, Flame, Rocket, Lock, Users, Trash2, UserPlus, MessageSquare, MessagesSquare, Send, Clock, StickyNote, X, FolderPlus, Search, AlertTriangle, ClipboardList, ThumbsUp } from "lucide-react";
import StudentIdeas from "./StudentIdeas";
import StudentDiscussion from "./StudentDiscission";

export default function StudentDashboard(p) {
  const expired = p.isActiveProblemExpired;
  const myDevs = p.developments.filter((d) => p.ideas.find((i) => i.id === d.ideaId)?.studentId === p.currentStudentId);

  // member search for "Create Group"
  const memberQuery = (p.memberSearchQuery || "").trim().toLowerCase();
  const pendingIds = new Set((p.pendingMembers || []).map((m) => m.id));
  const inAnotherGroup = (s) => !!s.groupId && p.groups.some((g) => g.id === s.groupId);
  const groupNameOf = (s) => p.groups.find((g) => g.id === s.groupId)?.name;
  const findStudents = (q, skip) => q
    ? p.registeredStudents.filter((s) => s.id !== p.currentStudentId && !skip(s) && (s.name || "").toLowerCase().includes(q)).slice(0, 6)
    : [];
  const suggestions = findStudents(memberQuery, (s) => pendingIds.has(s.id));

  const tabBtn = (key, label, Icon, color) => {
    const active = p.studentView === key;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => { p.setStudentView(key); p.setShowSidebar(false); }}
        className={`pill ${active ? "pill-active" : ""} ${color} text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5`}
      >
        <Icon className="w-4 h-4" /> {label}
      </button>
    );
  };
  const tabs = (
    <div className="card flex flex-wrap items-center justify-between gap-4">
      <div>
        <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/40 px-2 py-0.5 rounded">Student Dashboard</span>
        <h2 className="text-lg font-bold mt-1">Hi {p.currentUser?.name || "Student"} — Your Workspace</h2>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {tabBtn("board", "Ideas Board", StickyNote, "bg-indigo-600 hover:bg-indigo-700")}
        {tabBtn("groups", "Groups", Users, "bg-teal-600 hover:bg-teal-700")}
        {tabBtn("discussion", "Class Discussion", MessagesSquare, "bg-purple-600 hover:bg-purple-700")}
        {tabBtn("tasks", "My Task", ClipboardList, "bg-emerald-600 hover:bg-emerald-700")}
      </div>
    </div>
  );

  // problem info (title, timer, expiry, switcher) - shown on both screens
  const renderProblemCard = (showForm) => (
    <div className="card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/50 px-2 py-0.5 rounded">Active Question</span>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${expired ? "text-white bg-red-600" : "text-red-600 bg-red-50 dark:bg-red-950/50"}`}><Clock className="w-3 h-3" /> {p.timeLeft}</span>
          </div>
          <h2 className="text-base font-bold">{p.activeProblem?.title || "No active problem yet"}</h2>
          <p className="text-xs muted mt-1">{p.activeProblem?.description || ""}</p>
          {p.activeProblem?.deadline && <p className="text-[11px] muted mt-1">Expires: {new Date(p.activeProblem.deadline).toLocaleString()}</p>}
        </div>
        {p.visibleProblems.length > 0 && (
          <select value={p.activeProblem?.id || ""} onChange={(e) => p.setSelectedProblemId(e.target.value)} className="field px-3 py-1.5 text-xs font-medium max-w-full">
            {p.visibleProblems.map((prob) => <option key={prob.id} value={prob.id}>{p.isProblemExpired(prob) ? "⛔ " : ""}Task: {prob.title.substring(0, 30)}</option>)}
          </select>
        )}
      </div>

      {expired ? (
        <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> This problem has expired
          <span className="font-medium opacity-80">— you can still read everything, but ideas, comments, replies and votes are closed.</span>
        </div>
      ) : showForm && p.activeProblem && (
        <div className="mt-4 pt-4 border-t flex flex-wrap gap-3 items-center">
          <input type="text" placeholder="Write your idea..." value={p.newIdeaContent} onChange={(e) => p.setNewIdeaContent(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); p.handleAddIdea(); } }} className="field flex-1 min-w-[220px] text-xs px-3 py-2" />
          <select value={p.newIdeaColor} onChange={(e) => p.setNewIdeaColor(e.target.value)} className="field text-xs px-2 py-2">
            <option value="bg-yellow-200 border-yellow-400 text-yellow-900">Yellow</option>
            <option value="bg-green-200 border-green-400 text-green-900">Green</option>
            <option value="bg-blue-200 border-blue-400 text-blue-900">Blue</option>
            <option value="bg-purple-200 border-purple-400 text-purple-900">Purple</option>
          </select>
          <select value={p.newIdeaVisibility} onChange={(e) => p.setNewIdeaVisibility(e.target.value)} className="field text-xs px-2 py-2">
            <option value="class">Everyone (Class)</option>
            <option value="teacher">Only Teacher</option>
          </select>
          <button type="button" onClick={p.handleAddIdea} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"><StickyNote className="w-3.5 h-3.5" /> Post Opinion</button>
        </div>
      )}
    </div>
  );

  /* ---------- My Task data (everything already exists in the system) ---------- */
  const cid = p.currentStudentId;
  const me = p.leaderboardData.find((s) => s.id === cid);
  const myIdeas = p.ideas.filter((i) => i.studentId === cid);
  const myVotes = myIdeas.reduce((n, i) => n + (i.votes || 0), 0);
  const myIdeaComments = p.ideas.flatMap((i) => (i.ideaComments || []).filter((c) => c.studentId === cid).map((c) => ({ ...c, on: i.content })));
  const myQuestions = p.problemComments.filter((pc) => pc.studentId === cid);
  const myReplies = p.problemComments.flatMap((pc) => (pc.studentReplies || []).filter((r) => r.studentId === cid).map((r) => ({ ...r, on: pc.text })));
  const myCommentsTotal = myIdeaComments.length + myQuestions.length + myReplies.length;
  const problemTitle = (id) => p.problems.find((x) => x.id === id)?.title || "—";

  /* ---------- Groups: its own screen (create group + member search + all groups) ---------- */
  const groupsView = (
      <>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          <div className="xl:col-span-5 min-w-0">
        <div className="card border-indigo-300 dark:border-indigo-800">
        <div className="flex items-center gap-2.5 mb-3">
          <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow"><FolderPlus className="w-5 h-5" /></span>
          <div>
            <h2 className="font-bold text-sm leading-tight">Create Group</h2>
            <p className="text-[10px] muted">Name your group and search members by name</p>
          </div>
        </div>
        <form onSubmit={p.handleCreateGroup} className="space-y-2.5">
          <input type="text" placeholder="New group name..." value={p.newGroupName} onChange={(e) => p.setNewGroupName(e.target.value)} className="field w-full text-xs px-3 py-2" />

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="Search member by name..." value={p.memberSearchQuery || ""} onChange={(e) => p.setMemberSearchQuery(e.target.value)} className="field w-full text-xs pl-8 pr-3 py-2" />
          </div>

          {memberQuery && (
            <div className="subcard divide-y divide-slate-200 dark:divide-slate-700 overflow-hidden">
              {suggestions.length === 0 && <p className="text-[11px] muted px-3 py-2">No student found with this name</p>}
              {suggestions.map((s) => {
                const taken = inAnotherGroup(s);
                return (
                  <button key={s.id} type="button" onClick={() => p.handlePickMember(s)} className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left hover:bg-indigo-50 dark:hover:bg-slate-700/60">
                    <span className="truncate">{s.avatar} {s.name}</span>
                    {taken
                      ? <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full shrink-0">In {groupNameOf(s) || "another group"}</span>
                      : <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0"><UserPlus className="w-3 h-3" /> Add</span>}
                  </button>
                );
              })}
            </div>
          )}

          {(p.pendingMembers || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {p.pendingMembers.map((m) => (
                <span key={m.id} className="inline-flex items-center gap-1 text-[11px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 pl-2 pr-1 py-0.5 rounded-full">
                  {m.avatar} {m.name}
                  <button type="button" onClick={() => p.handleRemovePending(m.id)} className="p-0.5 rounded-full hover:bg-indigo-200 dark:hover:bg-indigo-800"><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
          )}

          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"><FolderPlus className="w-4 h-4" /> Create Group</button>
        </form>
      </div>
          </div>
          <div className="xl:col-span-7 min-w-0">
        <div className="card">
        <h3 className="font-bold text-xs muted uppercase mb-3 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> All Class Groups ({p.groups.length})</h3>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {p.groups.length === 0 && <p className="text-xs muted">No groups yet — create the first one above.</p>}
          {p.groups.map((g) => {
            const members = p.students.filter((s) => s.groupId === g.id);
            return (
              <div key={g.id} className={`p-3 rounded-xl border ${g.id === p.currentGroup?.id ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800" : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"}`}>
                <div className="flex justify-between text-xs font-bold mb-1.5"><span>{g.name}{g.id === p.currentGroup?.id && <span className="ml-1.5 text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full">Your group</span>}</span><span>{members.length}</span></div>
                {members.map((m) => (
                  <div key={m.id} className="flex justify-between bg-white dark:bg-slate-900 px-2 py-1 rounded border dark:border-slate-700 text-xs mb-1">
                    <span>{m.avatar} {m.name}</span>
                    {m.userId === p.currentUser?.uid && <button title="Leave group" onClick={() => p.handleRemoveMemberFromGroup(g.id, m.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                ))}
                <form onSubmit={(e) => { e.preventDefault(); p.handleAddMemberToGroup(g.id); }} className="flex gap-1.5 mt-1.5">
                  <input type="text" placeholder="Add member by name..." value={p.groupMemberInputs[g.id] || ""} onChange={(e) => p.setGroupMemberInputs({ ...p.groupMemberInputs, [g.id]: e.target.value })} className="field flex-1 min-w-0 text-[11px] px-2 py-1" />
                  <button type="submit" className="bg-indigo-600 text-white px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-0.5"><UserPlus className="w-3 h-3" /> Add</button>
                </form>
                {findStudents((p.groupMemberInputs[g.id] || "").trim().toLowerCase(), (s) => s.groupId === g.id).map((s) => (
                  <button key={s.id} type="button" onClick={() => p.handleAddMemberToGroup(g.id, s)} className="w-full flex justify-between gap-2 px-2 py-1.5 text-[11px] text-left rounded hover:bg-indigo-50 dark:hover:bg-slate-700/60">
                    <span className="truncate">{s.avatar} {s.name}</span>
                    <span className="shrink-0 font-bold text-indigo-600">{inAnotherGroup(s) ? `In ${groupNameOf(s)}` : "+ Add"}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
          </div>
        </div>
      </>
  );

  /* ---------- My Task: performance, assigned tasks, my comments ---------- */
  const tasksView = (
      <>

        <div className="card">
          <h2 className="font-bold text-sm mb-3 flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-600" /> My Performance</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            {[["Ideas", myIdeas.length], ["Votes received", myVotes], ["Comments", myCommentsTotal], ["Streak", `${me?.streak || 0}d`]].map(([l, v]) => (
              <div key={l} className="subcard py-3"><div className="text-lg font-black text-indigo-600 dark:text-indigo-300">{v}</div><div className="text-[10px] muted">{l}</div></div>
            ))}
          </div>
        </div>

        <div className="card border-2 border-indigo-300 dark:border-indigo-800">
          <h2 className="font-bold text-sm mb-3 flex items-center gap-2"><Rocket className="w-4 h-4 text-indigo-600" /> My Assigned Tasks ({myDevs.length})</h2>
          {myDevs.length === 0 && <p className="text-xs muted">No tasks assigned to you yet.</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {myDevs.map((d) => {
              const idea = p.ideas.find((i) => i.id === d.ideaId);
              const stageObj = p.DEVELOPMENT_STAGES.find((s) => s.key === d.stage);
              return (
                <div key={d.id} className="p-3 rounded-xl bg-indigo-50/60 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-900 text-xs">
                  <p className="font-semibold italic mb-1">"{idea?.content}"</p>
                  {stageObj && <span className={`inline-flex font-bold px-2 py-0.5 rounded-full border ${stageObj.cls}`}>{stageObj.emoji} {stageObj.label}</span>}
                  {d.note && <p className="mt-1.5"><b>Next:</b> {d.note}</p>}
                  {d.deadline && <p className="mt-1 text-[11px] muted">Deadline: {new Date(d.deadline).toLocaleString()}</p>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <h2 className="font-bold text-sm mb-3 flex items-center gap-2"><StickyNote className="w-4 h-4 text-indigo-600" /> My Ideas ({myIdeas.length})</h2>
          {myIdeas.length === 0 && <p className="text-xs muted">You have not posted any ideas yet.</p>}
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            {myIdeas.map((i) => (
              <div key={i.id} className="subcard px-3 py-2 text-xs">
                <p>{i.content}</p>
                <p className="text-[10px] muted mt-1 flex items-center gap-1 flex-wrap">📌 {problemTitle(i.problemId)} • <ThumbsUp className="w-3 h-3" /> {i.votes || 0}{i.rating > 0 ? ` • ${"★".repeat(i.rating)}` : ""}{i.badge ? ` • ${i.badge}` : ""}</p>
                {i.teacherReply && <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300"><b>Teacher: </b>{i.teacherReply}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="font-bold text-sm mb-3 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-emerald-600" /> My Comments ({myCommentsTotal})</h2>
          {myCommentsTotal === 0 && <p className="text-xs muted">You have not written any comments yet.</p>}
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            {myQuestions.map((c) => (
              <div key={"q" + c.id} className="subcard px-3 py-2 text-xs">
                <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 mb-0.5">Question to teacher • {c.time}</p>
                <p>{c.text}</p>
                {c.teacherReply && <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300"><b>Teacher: </b>{c.teacherReply}</p>}
              </div>
            ))}
            {myReplies.map((c) => (
              <div key={"r" + c.id} className="subcard px-3 py-2 text-xs">
                <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 mb-0.5">Reply in discussion • {c.time}</p>
                <p>{c.text}</p>
                <p className="text-[10px] muted mt-1 truncate">On: {c.on}</p>
              </div>
            ))}
            {myIdeaComments.map((c) => (
              <div key={"c" + c.id} className="subcard px-3 py-2 text-xs">
                <p className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 mb-0.5">Comment on an idea • {c.time}</p>
                <p>{c.text}</p>
                <p className="text-[10px] muted mt-1 truncate">On: {c.on}</p>
              </div>
            ))}
          </div>
        </div>
      </>
  );

  /* ---------- Class Discussion ---------- */
  const discussionView = <StudentDiscussion {...p} />;

  /* ---------- Ideas Board ---------- */
  return (
    <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto grid grid-cols-12 gap-4 sm:gap-6">
      <aside className={`fixed inset-y-0 left-0 z-[60] w-[88%] max-w-sm overflow-y-auto overscroll-contain drawer-bg p-3 shadow-2xl transition-transform duration-300 ${p.showSidebar ? "translate-x-0" : "-translate-x-full"} lg:static lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none lg:col-span-4 col-span-12 min-w-0 flex flex-col gap-4 sm:gap-5`}>
        <div className="lg:hidden flex items-center justify-between pb-2 border-b">
          <span className="font-extrabold text-sm">Class<span className="text-orange-500">Brainstorm</span> • Menu</span>
          <button onClick={() => p.setShowSidebar(false)} className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border"><X className="w-4 h-4" /></button>
        </div>

        {/* 2. Leaderboard */}
        <div className="leader-card">
          <div className="flex items-center justify-between pb-2 border-b border-amber-200 dark:border-amber-800 mb-3">
            <div className="flex items-center gap-1.5"><Trophy className="w-4 h-4 text-amber-600" /><h2 className="leader-title font-bold text-sm">Top 5 Thinkers & Streaks</h2></div>
            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1"><Flame className="w-3 h-3 text-orange-600 fill-orange-500" /> Live Ranking</span>
          </div>
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {p.leaderboardData.slice(0, 5).map((st, rank) => (
              <div key={st.id} className="leader-row">
                <span className="truncate font-medium">{rank + 1}. {st.avatar} {st.id === p.currentStudentId ? `${st.name} (You)` : st.name}</span>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">{st.ideasCount || 0} Ideas</span>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Private chat */}
        <div className="card flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b mb-3">
            <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-emerald-600" /><h2 className="font-bold text-sm">Private Group Chat</h2></div>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded"><Lock className="w-3 h-3" /> Hidden</span>
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[180px] mb-3">
            {p.privateChats.filter((c) => c.groupId === p.currentGroup?.id).map((chat) => (
              <div key={chat.id} className="subcard p-2.5 text-xs">
                <div className="flex justify-between mb-1">
                  <span className="font-bold">{chat.sender}</span>
                  <span className="text-[10px] text-slate-400">{chat.time}<p.ActionBtns canEdit={chat.studentId === p.currentStudentId} canDelete={chat.studentId === p.currentStudentId} onEdit={() => p.setEditing("chat:" + chat.id)} onDelete={() => p.handleDeleteChat(chat)} /></span>
                </div>
                {p.editing === "chat:" + chat.id
                  ? <p.InlineEdit initial={chat.text} names={p.mentionNames} onSave={(v) => p.handleEditChat(chat.id, v)} onCancel={() => p.setEditing(null)} />
                  : <p><p.MentionText text={chat.text} names={p.mentionNames} /></p>}
              </div>
            ))}
          </div>
          <form onSubmit={p.handleSendPrivateChat} className="flex gap-2">
            <p.MentionInput placeholder={p.currentGroup ? "Message your group..." : "Join a group to chat"} value={p.newChatText} onChange={p.setNewChatText} names={p.mentionNames} disabled={!p.currentGroup} className="text-xs px-3 py-2" />
            <button type="submit" disabled={!p.currentGroup} className="bg-emerald-600 disabled:opacity-50 text-white px-3 py-2 rounded-lg"><Send className="w-3.5 h-3.5" /></button>
          </form>
        </div>
      </aside>

      <div className="col-span-12 lg:col-span-8 min-w-0 flex flex-col gap-4 sm:gap-5">
        {tabs}
        {renderProblemCard(true)}
        {/* only this area changes when a tab is clicked (it used to be just the Class Canvas) */}
        {p.studentView === "groups" ? groupsView
          : p.studentView === "tasks" ? tasksView
          : p.studentView === "discussion" ? discussionView
          : <StudentIdeas {...p} />}
      </div>
    </main>
  );
}