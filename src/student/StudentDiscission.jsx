import React from "react";
import { HelpCircle, AlertTriangle } from "lucide-react";

export default function StudentDiscussion(p) {
  const expired = p.isActiveProblemExpired;

  return (
    <section className="min-w-0 flex flex-col gap-4 sm:gap-5">
    <div className="card">
      <div className="flex items-center gap-2 pb-3 border-b mb-3 flex-wrap">
        <HelpCircle className="w-4 h-4 text-indigo-600" />
        <h2 className="font-bold text-sm">Class Discussion</h2>
        {expired && <span className="text-[10px] font-bold text-white bg-red-600 px-2 py-0.5 rounded-full ml-auto">This problem has expired</span>}
      </div>
      <div className="space-y-2 mb-3 max-h-[55vh] min-h-[200px] overflow-y-auto pr-1">
        {p.visibleProblemComments.length === 0 && <p className="text-xs muted">No questions yet.</p>}
        {p.visibleProblemComments.map((pc) => (
          <div key={pc.id} className="subcard p-2.5 text-xs">
            <div className="flex justify-between mb-0.5">
              <span className="font-bold text-indigo-900 dark:text-indigo-300">{pc.studentName}</span>
              <span className="text-[10px] text-slate-400">{pc.time}<p.ActionBtns canEdit={!expired && pc.studentId === p.currentStudentId} canDelete={!expired && pc.studentId === p.currentStudentId} onEdit={() => p.setEditing("pc:" + pc.id)} onDelete={() => p.handleDeleteQuestion(pc)} /></span>
            </div>
            {p.editing === "pc:" + pc.id
              ? <p.InlineEdit initial={pc.text} names={p.mentionNames} onSave={(v) => p.handleEditQuestion(pc, v)} onCancel={() => p.setEditing(null)} />
              : <p className="text-slate-700 dark:text-slate-200"><p.MentionText text={pc.text} names={p.mentionNames} /></p>}
            {pc.teacherReply && <div className="mt-2 pl-3 border-l-2 border-emerald-500 text-[11px] text-emerald-900 dark:text-emerald-300"><b>Teacher: </b><p.MentionText text={pc.teacherReply} names={p.mentionNames} /></div>}
            {(pc.studentReplies || []).map((sr) => (
              <div key={sr.id} className="mt-1.5 pl-3 border-l-2 border-indigo-300 text-[11px] text-slate-700 dark:text-slate-200">
                <b>{sr.studentName}: </b>
                {p.editing === "sr:" + sr.id
                  ? <p.InlineEdit initial={sr.text} names={p.mentionNames} onSave={(v) => p.handleEditStudentReply(pc, sr.id, v)} onCancel={() => p.setEditing(null)} />
                  : <p.MentionText text={sr.text} names={p.mentionNames} />}
                <p.ActionBtns canEdit={!expired && sr.studentId === p.currentStudentId} canDelete={!expired && sr.studentId === p.currentStudentId} onEdit={() => p.setEditing("sr:" + sr.id)} onDelete={() => p.handleDeleteStudentReply(pc, sr)} />
              </div>
            ))}
            {!expired && (
              <div className="mt-2 flex gap-1.5">
                <p.MentionInput placeholder="Reply... (@ to mention)" value={p.newStudentReplyMap[pc.id] || ""} onChange={(v) => p.setNewStudentReplyMap({ ...p.newStudentReplyMap, [pc.id]: v })} names={p.mentionNames} onEnter={() => p.handleStudentReplyToComment(pc.id)} className="text-[11px] px-2 py-1" />
                <button type="button" onClick={() => p.handleStudentReplyToComment(pc.id)} className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-[11px] font-semibold px-2.5 py-1 rounded">Reply</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {expired ? (
        <p className="text-xs font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 rounded-lg px-3 py-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> This problem has expired — new questions and replies are disabled.</p>
      ) : (
        <form onSubmit={p.handleSendProblemComment} className="flex gap-2">
          <p.MentionInput placeholder="Ask the teacher... (@ to mention)" value={p.newProbCommentText} onChange={p.setNewProbCommentText} names={p.mentionNames} disabled={!p.activeProblem} className="text-xs px-3 py-2" />
          <button type="submit" disabled={!p.activeProblem} className="bg-indigo-600 disabled:opacity-50 text-white px-3 py-2 rounded-lg text-xs font-medium">Post</button>
        </form>
      )}
    </div>
    </section>
  );
}