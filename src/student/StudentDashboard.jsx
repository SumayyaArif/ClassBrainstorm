import React from "react";
import { Trophy, Flame, Rocket, Lock, Users, Trash2, UserPlus, MessageSquare, Send, Clock, StickyNote, X } from "lucide-react";
import StudentIdeas from "./StudentIdeas";

export default function StudentDashboard(p) {
  const myDevs = p.developments.filter((d) => p.ideas.find((i) => i.id === d.ideaId)?.studentId === p.currentStudentId);

  return (
    <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto grid grid-cols-12 gap-4 sm:gap-6">
      <aside className={`fixed inset-y-0 left-0 z-[60] w-[88%] max-w-sm overflow-y-auto overscroll-contain bg-slate-100 p-3 shadow-2xl transition-transform duration-300 ${p.showSidebar ? "translate-x-0" : "-translate-x-full"} lg:static lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none lg:col-span-4 col-span-12 min-w-0 flex flex-col gap-4 sm:gap-5`}>
        <div className="lg:hidden flex items-center justify-between pb-2 border-b border-slate-300">
          <span className="font-extrabold text-sm text-slate-800">Class<span className="text-orange-500">Brainstorm</span> • Menu</span>
          <button onClick={() => p.setShowSidebar(false)} className="p-1.5 rounded-lg bg-white border"><X className="w-4 h-4" /></button>
        </div>

        <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-slate-900 rounded-2xl p-4 border border-amber-300 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-amber-200 mb-3">
            <div className="flex items-center gap-1.5"><Trophy className="w-4 h-4 text-amber-600" /><h2 className="font-bold text-slate-900 text-sm">Top 5 Thinkers & Streaks</h2></div>
            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1"><Flame className="w-3 h-3 text-orange-600 fill-orange-500" /> Live Ranking</span>
          </div>
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {p.leaderboardData.slice(0, 5).map((st, rank) => (
              <div key={st.id} className="flex items-center justify-between p-2.5 rounded-xl border text-xs bg-white border-slate-200">
                <span className="truncate font-medium">{rank + 1}. {st.avatar} {st.id === p.currentStudentId ? `${st.name} (You)` : st.name}</span>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{st.ideasCount} Ideas</span>
              </div>
            ))}
          </div>
        </div>

        {myDevs.length > 0 && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-indigo-300 shadow-md">
            <h2 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2"><Rocket className="w-4 h-4 text-indigo-600" /> My Assigned Tasks</h2>
            <div className="space-y-2.5">
              {myDevs.map((d) => {
                const idea = p.ideas.find((i) => i.id === d.ideaId);
                const stageObj = p.DEVELOPMENT_STAGES.find((s) => s.key === d.stage);
                return (
                  <div key={d.id} className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 text-xs">
                    <p className="font-semibold italic mb-1">"{idea?.content}"</p>
                    {stageObj && <span className={`inline-flex font-bold px-2 py-0.5 rounded-full border ${stageObj.cls}`}>{stageObj.emoji} {stageObj.label}</span>}
                    {d.note && <p className="mt-1.5 text-slate-700"><b>Next:</b> {d.note}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
          <h2 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2"><Users className="w-4 h-4 text-indigo-600" /> All Class Groups ({p.groups.length})</h2>
          <div className="space-y-3 max-h-[260px] overflow-y-auto mb-3">
            {p.groups.map((g) => {
              const members = p.students.filter((s) => s.groupId === g.id);
              return (
                <div key={g.id} className={`p-3 rounded-xl border ${g.id === p.currentGroup?.id ? "bg-indigo-50/70 border-indigo-300" : "bg-slate-50 border-slate-200"}`}>
                  <div className="flex justify-between text-xs font-bold mb-1.5"><span>{g.name}</span><span>{members.length}</span></div>
                  {members.map((m) => (
                    <div key={m.id} className="flex justify-between bg-white px-2 py-1 rounded border text-xs mb-1">
                      <span>{m.avatar} {m.name}</span>
                      <button onClick={() => p.handleRemoveMemberFromGroup(g.id, m.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                  <form onSubmit={(e) => p.handleAddMemberToGroup(g.id, e)} className="flex gap-1.5 mt-1.5">
                    <input type="text" placeholder="Add student..." value={p.groupMemberInputs[g.id] || ""} onChange={(e) => p.setGroupMemberInputs({ ...p.groupMemberInputs, [g.id]: e.target.value })} className="flex-1 text-[11px] px-2 py-1 border rounded-lg bg-white" />
                    <button type="submit" className="bg-indigo-600 text-white px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-0.5"><UserPlus className="w-3 h-3" /> Add</button>
                  </form>
                </div>
              );
            })}
          </div>
          <form onSubmit={p.handleCreateGroup} className="flex gap-2 pt-2 border-t">
            <input type="text" placeholder="New group name..." value={p.newGroupName} onChange={(e) => p.setNewGroupName(e.target.value)} className="flex-1 text-xs px-3 py-1.5 border rounded-lg" />
            <button type="submit" className="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium">Create Group</button>
          </form>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-emerald-600" /><h2 className="font-bold text-slate-800 text-sm">Private Group Chat</h2></div>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded"><Lock className="w-3 h-3" /> Hidden</span>
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[180px] mb-3">
            {p.privateChats.filter((c) => c.groupId === p.currentGroup?.id).map((chat) => (
              <div key={chat.id} className="bg-slate-50 p-2.5 rounded-xl border text-xs">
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
            <p.MentionInput placeholder={p.currentGroup ? "Message your group..." : "Join a group to chat"} value={p.newChatText} onChange={p.setNewChatText} names={p.mentionNames} disabled={!p.currentGroup} className="text-xs px-3 py-2 border rounded-lg" />
            <button type="submit" disabled={!p.currentGroup} className="bg-emerald-600 text-white px-3 py-2 rounded-lg"><Send className="w-3.5 h-3.5" /></button>
          </form>
        </div>
      </aside>

      <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 sm:gap-5">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3 mb-2">
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">Active Question</span>
                <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2.5 py-0.5 rounded-full flex items-center gap-1"><Clock className="w-3 h-3" /> {p.timeLeft}</span>
              </div>
              <h2 className="text-base font-bold text-slate-900">{p.activeProblem?.title || "No active problem yet"}</h2>
              <p className="text-xs text-slate-500 mt-1">{p.activeProblem?.description || ""}</p>
            </div>
            {p.visibleProblems.length > 0 && (
              <select value={p.selectedProblemId} onChange={(e) => p.setSelectedProblemId(e.target.value)} className="bg-slate-50 border rounded-lg px-3 py-1.5 text-xs font-medium">
                {p.visibleProblems.map((prob) => <option key={prob.id} value={prob.id}>Task: {prob.title.substring(0, 30)}</option>)}
              </select>
            )}
          </div>
          {p.activeProblem && (
            <div className="mt-4 pt-4 border-t flex flex-wrap gap-3 items-center">
              <input type="text" placeholder="Write your idea..." value={p.newIdeaContent} onChange={(e) => p.setNewIdeaContent(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); p.handleAddIdea(); } }} className="flex-1 min-w-[220px] text-xs px-3 py-2 border rounded-lg" />
              <select value={p.newIdeaColor} onChange={(e) => p.setNewIdeaColor(e.target.value)} className="text-xs border rounded-lg px-2 py-2 bg-slate-50">
                <option value="bg-yellow-200 border-yellow-400 text-yellow-900">🟨 Yellow</option>
                <option value="bg-green-200 border-green-400 text-green-900">🟩 Green</option>
                <option value="bg-blue-200 border-blue-400 text-blue-900">🟦 Blue</option>
                <option value="bg-purple-200 border-purple-400 text-purple-900">🟪 Purple</option>
              </select>
              <select value={p.newIdeaVisibility} onChange={(e) => p.setNewIdeaVisibility(e.target.value)} className="text-xs border rounded-lg px-2 py-2 bg-slate-50">
                <option value="class">🌐 Everyone (Class)</option>
                <option value="teacher">🔒 Only Teacher</option>
              </select>
              <button type="button" onClick={p.handleAddIdea} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"><StickyNote className="w-3.5 h-3.5" /> Post Opinion</button>
            </div>
          )}
        </div>
        <StudentIdeas {...p} />
      </div>
    </main>
  );
}
