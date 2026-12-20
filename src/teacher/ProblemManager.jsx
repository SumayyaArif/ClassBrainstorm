import React from "react";
import { FileText, Layers, Link2, Edit3, Trash2, Calendar, Lock, Eye, UserCheck, AlertTriangle } from "lucide-react";

export default function ProblemManager(p) {
  return (
    <div className="card">
      <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
        <FileText className="w-4 h-4 text-indigo-600" /> Manage Problems
        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/50 px-2 py-0.5 rounded-full ml-auto">{p.visibleProblems.length} visible</span>
      </h3>
      <div className="flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
        {p.visibleProblems.length === 0 && <p className="text-xs muted">No problems yet — click “Create Problem”.</p>}
        {p.visibleProblems.map((prob) => {
          const canSee = prob.peerResponsesVisible !== false;
          const clusters = p.clusteredIdeasByProblem[prob.id] || [];
          const similarCount = clusters.filter((c) => c.items.length >= 2).length;
          const owner = p.isProblemOwner(prob);
          const expired = p.isProblemExpired(prob);
          return (
            <div key={prob.id} onClick={() => { p.setSelectedProblemId(prob.id); p.setShowSidebar(false); }} className={`p-4 rounded-xl border transition cursor-pointer relative ${p.activeProblem?.id === prob.id ? "bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-500 ring-1 ring-emerald-500" : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"}`}>
              <div className="flex justify-between items-start mb-1 pr-12 gap-2">
                <h3 className="font-bold text-sm">{prob.title}</h3>
                <span className="text-[10px] text-slate-400 shrink-0">{prob.createdTime}</span>
              </div>
              <p className="text-xs muted line-clamp-2 mb-3">{prob.description}</p>
              <div className="flex flex-wrap gap-1.5 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1"><Layers className="w-3 h-3" /> {clusters.length} cluster{clusters.length === 1 ? "" : "s"}</span>
                {similarCount > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white flex items-center gap-1"><Link2 className="w-3 h-3" /> {similarCount} similar</span>}
                {expired && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Expired</span>}
              </div>
              {owner && (
                <div className="absolute top-3 right-3 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => p.handleEditProblemClick(prob)} className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-md" title="Edit (you can also extend the expiry)"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => p.handleDeleteProblem(prob.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              )}
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 pt-2 border-t flex items-center gap-1 mb-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /><span>{expired ? "Expired on" : "Expires"}: {prob.deadline ? new Date(prob.deadline).toLocaleString() : "No expiry"}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t" onClick={(e) => e.stopPropagation()}>
                {owner ? (
                  <>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${canSee ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{canSee ? "👁️ Visible" : "🙈 Hidden"}</span>
                    <button onClick={() => p.handleToggleStudentsVisibility(prob.id)} className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-md border bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600">
                      {canSee ? <><Lock className="w-3 h-3" /> Hide</> : <><Eye className="w-3 h-3" /> Show</>}
                    </button>
                  </>
                ) : (
                  <span className="text-[10px] font-bold muted flex items-center gap-1"><UserCheck className="w-3 h-3" /> By {prob.teacherName || "Teacher"}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}