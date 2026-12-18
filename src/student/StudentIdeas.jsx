import React from "react";
import { Globe, Lock, ThumbsUp, EyeOff, Trash2, MessageSquare, Send, CornerDownRight, HelpCircle } from "lucide-react";

export default function StudentIdeas(p) {
  return (
    <section className="col-span-12 lg:col-span-8 min-w-0 flex flex-col gap-4 sm:gap-5">
      <div className="bg-slate-200/80 rounded-2xl p-3 sm:p-6 border border-slate-300 shadow-inner min-h-[380px] relative overflow-hidden flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 backdrop-blur px-4 py-2 rounded-xl border border-slate-200 shadow-sm z-10">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-700">Class Canvas ({p.displayedIdeas.length} ideas)</span>
            {!p.studentsCanSeeEachOther && (
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-3 h-3" /> Private Mode
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button onClick={() => p.setViewFilter("all")} className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition ${p.viewFilter === "all" ? "bg-indigo-600 text-white" : "text-slate-600"}`}>🌐 All Students Ideas</button>
            <button onClick={() => p.setViewFilter("my-group")} className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition ${p.viewFilter === "my-group" ? "bg-indigo-600 text-white" : "text-slate-600"}`}>👥 My Group Only</button>
          </div>
        </div>

        <div className="relative dot-grid-bg rounded-xl border border-slate-300 bg-slate-100/60 overflow-auto p-4" style={{ height: p.CANVAS_HEIGHT, minWidth: "100%" }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start auto-rows-min">
            {p.displayedIdeas.map((idea) => {
              const isOwner = idea.studentId === p.currentStudentId;
              const dev = p.getDevelopment(idea.id);
              const stageObj = dev ? p.DEVELOPMENT_STAGES.find((s) => s.key === dev.stage) : null;
              const canSeeProgress = dev && stageObj && (isOwner || dev.visibleToOthers !== false);
              return (
                <div key={idea.id} className={`p-4 rounded-xl border-2 shadow-sm flex flex-col self-start w-full ${idea.color}`}>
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
                    <button onClick={() => p.handleUpvoteIdea(idea.id)} className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded bg-white/60 hover:bg-white"><ThumbsUp className="w-3 h-3" /> {idea.votes}</button>
                    {isOwner && (
                      <>
                        <button onClick={() => p.handleToggleTeacherOnly(idea.id)} className="text-[10px] font-bold px-2 py-1 rounded bg-white/60 hover:bg-white">{idea.teacherOnly ? "Private" : "Public"}</button>
                        <button onClick={() => p.handleDeleteIdea(idea)} className="text-[10px] font-bold px-2 py-1 rounded bg-white/60 hover:bg-red-600 hover:text-white text-red-600 flex items-center gap-1"><Trash2 className="w-3 h-3" /> Delete</button>
                      </>
                    )}
                    <button onClick={() => p.setOpenIdeaCommentsId(p.openIdeaCommentsId === idea.id ? null : idea.id)} className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded bg-white/60 hover:bg-white"><MessageSquare className="w-3 h-3" /> {(idea.ideaComments || []).length}</button>
                  </div>
                  {p.openIdeaCommentsId === idea.id && (
                    <div className="mt-2 pt-2 border-t border-black/10 space-y-1.5">
                      {(idea.ideaComments || []).map((c) => (
                        <div key={c.id} className="bg-white/80 rounded-lg px-2 py-1.5 text-[11px]">
                          <div className="flex justify-between">
                            <span className="font-bold">{c.studentName}</span>
                            <span className="text-[10px] text-slate-500">{c.time}<p.ActionBtns canEdit={c.studentId === p.currentStudentId} canDelete={c.studentId === p.currentStudentId} onEdit={() => p.setEditing("ic:" + c.id)} onDelete={() => p.handleDeleteIdeaComment(idea, c)} /></span>
                          </div>
                          {p.editing === "ic:" + c.id
                            ? <p.InlineEdit initial={c.text} names={p.mentionNames} onSave={(v) => p.handleEditIdeaComment(idea, c.id, v)} onCancel={() => p.setEditing(null)} />
                            : <p><p.MentionText text={c.text} names={p.mentionNames} /></p>}
                        </div>
                      ))}
                      <form onSubmit={(e) => { e.preventDefault(); p.handleAddIdeaComment(idea.id); }} className="flex gap-1.5">
                        <p.MentionInput value={p.newIdeaCommentMap[idea.id] || ""} onChange={(v) => p.setNewIdeaCommentMap({ ...p.newIdeaCommentMap, [idea.id]: v })} names={p.mentionNames} placeholder="Add a comment..." className="text-[11px] px-2 py-1.5 rounded-lg border bg-white/90" />
                        <button type="submit" className="px-2 py-1.5 rounded-lg bg-slate-800 text-white"><Send className="w-3 h-3" /></button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
          <HelpCircle className="w-4 h-4 text-indigo-600" />
          <h2 className="font-bold text-slate-800 text-sm">Class Discussion</h2>
        </div>
        <div className="space-y-2 mb-3 max-h-[160px] overflow-y-auto">
          {p.visibleProblemComments.map((pc) => (
            <div key={pc.id} className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
              <div className="flex justify-between mb-0.5">
                <span className="font-bold text-indigo-900">{pc.studentName}</span>
                <span className="text-[10px] text-slate-400">{pc.time}<p.ActionBtns canEdit={pc.studentId === p.currentStudentId} canDelete={pc.studentId === p.currentStudentId} onEdit={() => p.setEditing("pc:" + pc.id)} onDelete={() => p.handleDeleteQuestion(pc)} /></span>
              </div>
              {p.editing === "pc:" + pc.id
                ? <p.InlineEdit initial={pc.text} names={p.mentionNames} onSave={(v) => p.handleEditQuestion(pc, v)} onCancel={() => p.setEditing(null)} />
                : <p className="text-slate-700"><p.MentionText text={pc.text} names={p.mentionNames} /></p>}
              {pc.teacherReply && <div className="mt-2 pl-3 border-l-2 border-emerald-500 text-[11px] text-emerald-900"><b>Teacher: </b><p.MentionText text={pc.teacherReply} names={p.mentionNames} /></div>}
              {(pc.studentReplies || []).map((sr) => (
                <div key={sr.id} className="mt-1.5 pl-3 border-l-2 border-indigo-300 text-[11px] text-slate-700">
                  <b>{sr.studentName}: </b>
                  {p.editing === "sr:" + sr.id
                    ? <p.InlineEdit initial={sr.text} names={p.mentionNames} onSave={(v) => p.handleEditStudentReply(pc, sr.id, v)} onCancel={() => p.setEditing(null)} />
                    : <p.MentionText text={sr.text} names={p.mentionNames} />}
                  <p.ActionBtns canEdit={sr.studentId === p.currentStudentId} canDelete={sr.studentId === p.currentStudentId} onEdit={() => p.setEditing("sr:" + sr.id)} onDelete={() => p.handleDeleteStudentReply(pc, sr)} />
                </div>
              ))}
              <div className="mt-2 flex gap-1.5">
                <p.MentionInput placeholder="Reply... (@ to mention)" value={p.newStudentReplyMap[pc.id] || ""} onChange={(v) => p.setNewStudentReplyMap({ ...p.newStudentReplyMap, [pc.id]: v })} names={p.mentionNames} onEnter={() => p.handleStudentReplyToComment(pc.id)} className="text-[11px] px-2 py-1 border rounded bg-white" />
                <button type="button" onClick={() => p.handleStudentReplyToComment(pc.id)} className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-[11px] font-semibold px-2.5 py-1 rounded">Reply</button>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={p.handleSendProblemComment} className="flex gap-2">
          <p.MentionInput placeholder="Ask the teacher... (@ to mention)" value={p.newProbCommentText} onChange={p.setNewProbCommentText} names={p.mentionNames} disabled={!p.activeProblem} className="text-xs px-3 py-2 border rounded-lg" />
          <button type="submit" disabled={!p.activeProblem} className="bg-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-medium">Post</button>
        </form>
      </div>
    </section>
  );
}
