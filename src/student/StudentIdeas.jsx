import React from "react";
import { Globe, Lock, ThumbsUp, EyeOff, Trash2, MessageSquare, Send, CornerDownRight, AlertTriangle } from "lucide-react";

export default function StudentIdeas(p) {
  const expired = p.isActiveProblemExpired;
  const dis = expired ? "opacity-50 cursor-not-allowed pointer-events-none" : "";

  return (
    <section className="min-w-0 flex flex-col gap-4 sm:gap-5">
      <div className="bg-slate-200/80 dark:bg-slate-900/60 rounded-2xl p-3 sm:p-6 border border-slate-300 dark:border-slate-800 shadow-inner min-h-[380px] relative overflow-hidden flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <Globe className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-100">Class Canvas ({p.displayedIdeas.length} ideas)</span>
            {!p.studentsCanSeeEachOther && (
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-3 h-3" /> Private Mode
              </span>
            )}
            {expired && (
              <span className="text-[10px] font-bold text-white bg-red-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> This problem has expired
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button onClick={() => p.setViewFilter("all")} className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition ${p.viewFilter === "all" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>🌐 All Students Ideas</button>
            <button onClick={() => p.setViewFilter("my-group")} className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition ${p.viewFilter === "my-group" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>👥 My Group Only</button>
          </div>
        </div>

        <div className="relative dot-grid-bg rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-950/60 overflow-auto p-4" style={{ height: p.CANVAS_HEIGHT, minWidth: "100%" }}>
          {p.displayedIdeas.length === 0 && <p className="text-xs muted text-center mt-10">No ideas yet for this problem.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start auto-rows-min">
            {p.displayedIdeas.map((idea) => {
              const isOwner = idea.studentId === p.currentStudentId;
              const dev = p.getDevelopment(idea.id);
              const stageObj = dev ? p.DEVELOPMENT_STAGES.find((s) => s.key === dev.stage) : null;
              const canSeeProgress = dev && stageObj && (isOwner || dev.visibleToOthers !== false);
              return (
                <div key={idea.id} className={`idea-note p-4 rounded-xl border-2 shadow-sm flex flex-col self-start w-full ${idea.color}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-black/10">{idea.tag}</span>
                    <span className="text-[10px] font-bold text-slate-700 bg-white/60 px-1.5 py-0.5 rounded">{idea.groupName}</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-800 mb-2 border-b border-black/10 pb-1 flex justify-between items-center gap-1 flex-wrap">
                    <span>by {isOwner ? `${idea.studentName} (you)` : idea.studentName}</span>
                    <div className="flex items-center gap-1">
                      {idea.teacherOnly && isOwner && <span className="text-[9px] bg-purple-700 text-white px-1.5 py-0.5 rounded-full font-bold">Teacher only</span>}
                      {idea.visibleToStudents === false && isOwner && <span className="text-[9px] bg-red-600 text-white px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5"><EyeOff className="w-2.5 h-2.5" /> Hidden</span>}
                      {isOwner && <span className="text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded font-bold">You</span>}
                    </div>
                  </div>
                  <p className="text-xs font-medium leading-relaxed">{idea.content}</p>
                  {(idea.rating > 0 || idea.badge) && (
                    <div className="mt-2 pt-2 border-t border-black/10 flex items-center justify-between text-[11px]">
                      {idea.rating > 0 && <span className="text-amber-600 font-bold">{"★".repeat(idea.rating)}</span>}
                      {idea.badge && <span className="bg-emerald-600 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-full">{idea.badge}</span>}
                    </div>
                  )}
                  {idea.teacherReply && (
                    <div className="mt-2 p-2 bg-white/80 rounded-lg border border-black/10 text-[11px]">
                      <span className="font-bold text-emerald-700 flex items-center gap-1"><CornerDownRight className="w-3 h-3" /> Teacher Feedback:</span>
                      <p className="mt-0.5 text-slate-700"><p.MentionText text={idea.teacherReply} names={p.mentionNames} /></p>
                    </div>
                  )}
                  {canSeeProgress && (
                    <div className="mt-2 p-2 bg-white/80 rounded-lg border border-black/10 text-[11px]">
                      <span className={`inline-flex items-center gap-1 font-bold px-1.5 py-0.5 rounded-full border ${stageObj.cls}`}>{stageObj.emoji} {stageObj.label}</span>
                      {dev.note && <p className="mt-1 text-slate-700"><b>Next step:</b> {dev.note}</p>}
                    </div>
                  )}
                  <div className="mt-4 pt-2 border-t border-black/10 flex justify-between items-center gap-1 flex-wrap">
                    <button onClick={() => p.handleUpvoteIdea(idea.id)} disabled={expired} className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded bg-white/60 hover:bg-white text-slate-800 ${dis}`}><ThumbsUp className="w-3 h-3" /> {idea.votes}</button>
                    {isOwner && (
                      <>
                        <button onClick={() => p.handleToggleTeacherOnly(idea.id)} disabled={expired} className={`text-[10px] font-bold px-2 py-1 rounded bg-white/60 hover:bg-white text-slate-800 ${dis}`}>{idea.teacherOnly ? "Private" : "Public"}</button>
                        <button onClick={() => p.handleDeleteIdea(idea)} disabled={expired} className={`text-[10px] font-bold px-2 py-1 rounded bg-white/60 hover:bg-red-600 hover:text-white text-red-600 flex items-center gap-1 ${dis}`}><Trash2 className="w-3 h-3" /> Delete</button>
                      </>
                    )}
                    <button onClick={() => p.setOpenIdeaCommentsId(p.openIdeaCommentsId === idea.id ? null : idea.id)} className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded bg-white/60 hover:bg-white text-slate-800"><MessageSquare className="w-3 h-3" /> {(idea.ideaComments || []).length}</button>
                  </div>
                  {p.openIdeaCommentsId === idea.id && (
                    <div className="mt-2 pt-2 border-t border-black/10 space-y-1.5">
                      {(idea.ideaComments || []).map((c) => (
                        <div key={c.id} className="bg-white/80 text-slate-800 rounded-lg px-2 py-1.5 text-[11px]">
                          <div className="flex justify-between">
                            <span className="font-bold">{c.studentName}</span>
                            <span className="text-[10px] text-slate-500">{c.time}<p.ActionBtns canEdit={!expired && c.studentId === p.currentStudentId} canDelete={!expired && c.studentId === p.currentStudentId} onEdit={() => p.setEditing("ic:" + c.id)} onDelete={() => p.handleDeleteIdeaComment(idea, c)} /></span>
                          </div>
                          {p.editing === "ic:" + c.id
                            ? <p.InlineEdit initial={c.text} names={p.mentionNames} onSave={(v) => p.handleEditIdeaComment(idea, c.id, v)} onCancel={() => p.setEditing(null)} />
                            : <p><p.MentionText text={c.text} names={p.mentionNames} /></p>}
                        </div>
                      ))}
                      {expired
                        ? <p className="text-[10px] font-bold text-red-700 bg-white/70 rounded px-2 py-1">This problem has expired — comments are closed.</p>
                        : (
                          <form onSubmit={(e) => { e.preventDefault(); p.handleAddIdeaComment(idea.id); }} className="flex gap-1.5">
                            <p.MentionInput value={p.newIdeaCommentMap[idea.id] || ""} onChange={(v) => p.setNewIdeaCommentMap({ ...p.newIdeaCommentMap, [idea.id]: v })} names={p.mentionNames} placeholder="Add a comment..." className="text-[11px] px-2 py-1.5" />
                            <button type="submit" className="px-2 py-1.5 rounded-lg bg-slate-800 text-white"><Send className="w-3 h-3" /></button>
                          </form>
                        )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </section>
  );
}