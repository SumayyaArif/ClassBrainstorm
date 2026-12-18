import React from "react";
import { Rocket, Edit3, Lock, Eye } from "lucide-react";

export default function AssignmentTasks(p) {
  return (
    <>
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm mb-1 flex items-center gap-2"><Rocket className="w-4 h-4 text-indigo-600" /> Assigned Tasks Pipeline</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-4">
          {p.DEVELOPMENT_STAGES.map((s) => {
            const items = p.developments.filter((d) => d.stage === s.key);
            return (
              <div key={s.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3 min-h-[200px]">
                <div className={`text-[11px] font-bold px-2 py-1 rounded-full border inline-flex items-center gap-1 mb-2 ${s.cls}`}>{s.emoji} {s.label}</div>
                <div className="space-y-2">
                  {items.map((d) => {
                    const idea = p.ideas.find((i) => i.id === d.ideaId);
                    return (
                      <div key={d.id} className="p-2 bg-white rounded-lg border text-[11px]">
                        <p className="font-bold text-slate-800 truncate">{idea?.studentName}</p>
                        <p className="text-slate-600 line-clamp-2 mt-0.5">{idea?.content}</p>
                        <div className="flex items-center justify-between mt-1.5">
                          {idea && <button onClick={() => p.handleOpenDevelop(idea)} className="text-[10px] font-bold text-indigo-600 flex items-center gap-0.5"><Edit3 className="w-3 h-3" /> Update</button>}
                          {d.visibleToOthers === false && <Lock className="w-2.5 h-2.5 text-amber-700" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2"><Rocket className="w-4 h-4 text-indigo-600" /> All Ideas — Assign Tasks</h3>
        <div className="space-y-6 max-h-[600px] overflow-y-auto pr-1">
          {p.visibleProblems.map((prob, idx) => {
            const probIdeas = p.ideas.filter((i) => i.problemId === prob.id);
            if (!probIdeas.length) return null;
            return (
              <div key={prob.id}>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-indigo-100">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white">Problem {idx + 1}</span>
                  <h4 className="font-bold text-slate-800 text-sm truncate">{prob.title}</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {probIdeas.map((idea) => {
                    const dev = p.getDevelopment(idea.id);
                    const stageObj = dev ? p.DEVELOPMENT_STAGES.find((s) => s.key === dev.stage) : null;
                    return (
                      <div key={idea.id} className="p-3.5 rounded-xl border bg-slate-50 text-xs flex flex-col justify-between space-y-2">
                        <div>
                          <div className="flex justify-between mb-1"><span className="font-bold text-indigo-900">{idea.studentName}</span><span className="text-[10px] text-slate-500">{idea.groupName}</span></div>
                          <p className="text-slate-700">{idea.content}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t">
                          {stageObj ? <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${stageObj.cls}`}>{stageObj.emoji} {stageObj.label}</span> : <span className="text-[10px] text-slate-400 italic">Not assigned</span>}
                          <button onClick={() => p.handleOpenDevelop(idea)} className="flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-md border bg-indigo-50 text-indigo-700"><Eye className="w-3 h-3" /> {dev ? "Update Task" : "Assign Task"}</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
