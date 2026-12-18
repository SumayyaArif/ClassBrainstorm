import React from "react";
import { Layers, ArrowLeft, Search, Link2, EyeOff, Eye, Rocket, HelpCircle } from "lucide-react";

export default function IdeaReview(p) {
  if (!p.queryProblem) {
    return (
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2"><Layers className="w-4 h-4 text-purple-600" /> Select a Problem to Review</h3>
        <div className="grid grid-cols-1 gap-3">
          {p.visibleProblems.map((prob, idx) => {
            const probIdeas = p.ideas.filter((i) => i.problemId === prob.id);
            const clusters = p.clusteredIdeasByProblem[prob.id] || [];
            return (
              <button key={prob.id} onClick={() => { p.setQueryProblemId(prob.id); p.setClusterSearch(""); p.setClusterFilter("all"); p.setExpandedClusters({}); }} className="text-left p-4 rounded-xl border-2 border-slate-200 hover:border-indigo-400 transition">
                <span className="text-[10px] font-bold uppercase text-indigo-700 bg-indigo-50 border px-2 py-0.5 rounded">Problem {idx + 1}</span>
                <h4 className="font-bold text-slate-900 text-sm mt-2">{prob.title}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{prob.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100">💡 {probIdeas.length} Ideas</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">🧩 {clusters.length} Clusters</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const prob = p.queryProblem;
  const probIdeas = p.ideas.filter((i) => i.problemId === prob.id);
  let clusters = p.clusteredIdeasByProblem[prob.id] || [];
  if (p.clusterSearch.trim()) {
    const q = p.clusterSearch.toLowerCase();
    clusters = clusters.map((c) => ({ ...c, items: c.items.filter((i) => i.content.toLowerCase().includes(q) || i.studentName.toLowerCase().includes(q)) })).filter((c) => c.items.length > 0);
  }
  const probQuestions = p.problemComments.filter((pc) => pc.problemId === prob.id);

  return (
    <>
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
        <button onClick={() => p.setQueryProblemId("")} className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 border px-3 py-1.5 rounded-lg">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Problems
        </button>
        <h3 className="font-bold text-slate-900 text-base mt-3">{prob.title}</h3>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <div className="relative">
            <input type="text" placeholder="Search ideas..." value={p.clusterSearch} onChange={(e) => p.setClusterSearch(e.target.value)} className="text-[11px] pl-7 pr-2 py-1.5 border rounded-lg bg-slate-50" />
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          </div>
          <select value={p.clusterSort} onChange={(e) => p.setClusterSort(e.target.value)} className="text-[11px] font-bold border rounded-lg px-2 py-1.5 bg-slate-50">
            <option value="size">Sort: Cluster size</option>
            <option value="votes">Sort: Most votes</option>
            <option value="rating">Sort: Highest rating</option>
          </select>
          <select value={p.clusterThreshold} onChange={(e) => p.setClusterThreshold(parseFloat(e.target.value))} className="text-[11px] font-bold border rounded-lg px-2 py-1.5 bg-slate-50">
            <option value={0.25}>Loose</option>
            <option value={0.35}>Balanced</option>
            <option value={0.5}>Strict</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-indigo-200 shadow-sm space-y-3">
        {clusters.map((cluster, ci) => {
          const color = p.CLUSTER_COLORS[ci % p.CLUSTER_COLORS.length];
          const isExpanded = !!p.expandedClusters[cluster.id];
          return (
            <div key={cluster.id} className={`rounded-xl border-2 ${color.border} ${color.bg} overflow-hidden`}>
              <button onClick={() => p.toggleCluster(cluster.id)} className="w-full text-left px-3 py-2.5 flex justify-between items-center">
                <span className="text-xs font-bold">▶ Cluster {ci + 1} ({cluster.items.length} ideas)</span>
                {cluster.items.length >= 2 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-700 text-white flex items-center gap-1"><Link2 className="w-3 h-3" /> Similar</span>}
              </button>
              {isExpanded && (
                <div className="px-3 pb-3 pt-1 space-y-3">
                  <div className="flex flex-wrap gap-2 p-2 bg-white/80 rounded-lg border">
                    <button onClick={() => p.handleBulkRateCluster(cluster, 5)} className="text-[10px] font-bold px-2 py-1 rounded bg-amber-500 text-white">★ 5 all</button>
                    <button onClick={() => p.handleBulkRateCluster(cluster, 4)} className="text-[10px] font-bold px-2 py-1 rounded bg-amber-500 text-white">★ 4 all</button>
                    <select onChange={(e) => { if (e.target.value) { p.handleBulkBadgeCluster(cluster, e.target.value); e.target.value = ""; } }} defaultValue="" className="text-[10px] font-bold border rounded px-1.5 py-1 bg-white">
                      <option value="">🏆 Bulk Badge...</option>
                      <option value="Best Solution ⭐">Best Solution ⭐</option>
                      <option value="Most Creative 💡">Most Creative 💡</option>
                      <option value="Top Policy 📜">Top Policy 📜</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {cluster.items.map((idea) => {
                      const dev = p.getDevelopment(idea.id);
                      const stageObj = dev ? p.DEVELOPMENT_STAGES.find((s) => s.key === dev.stage) : null;
                      return (
                        <div key={idea.id} className="p-3.5 rounded-xl border bg-white text-xs space-y-2.5">
                          <div className="flex justify-between font-bold text-indigo-900"><span>{idea.studentName}</span><span>{idea.groupName}</span></div>
                          <p className="text-slate-700">{idea.content}</p>
                          <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border">
                            <span className="text-[10px] font-bold">{idea.visibleToStudents === false ? "🙈 Hidden" : "👁️ Visible"}</span>
                            <button onClick={() => p.handleToggleIdeaVisibility(idea.id)} className="text-[10px] font-bold px-2 py-1 rounded border bg-white flex items-center gap-1">
                              {idea.visibleToStudents === false ? <><EyeOff className="w-3 h-3" /> Show</> : <><Eye className="w-3 h-3" /> Hide</>}
                            </button>
                          </div>
                          <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border">
                            {stageObj ? <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${stageObj.cls}`}>{stageObj.emoji} {stageObj.label}</span> : <span className="text-[10px] text-slate-400">Not assigned</span>}
                            <button onClick={() => p.handleOpenDevelop(idea)} className="text-[10px] font-bold px-2 py-1 rounded border bg-indigo-50 text-indigo-700 flex items-center gap-1"><Rocket className="w-3 h-3" /> {dev ? "Update" : "Assign"}</button>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="flex gap-1">{[1, 2, 3, 4, 5].map((star) => <button key={star} onClick={() => p.handleRateIdea(idea.id, star)} className={idea.rating >= star ? "text-amber-500" : "text-slate-300"}>★</button>)}</div>
                            <select value={idea.badge || ""} onChange={(e) => p.handleSetBadge(idea.id, e.target.value)} className="text-[10px] border rounded px-1.5 py-0.5 bg-white">
                              <option value="">No Badge</option>
                              <option value="Best Solution ⭐">Best Solution ⭐</option>
                              <option value="Most Creative 💡">Most Creative 💡</option>
                              <option value="Top Policy 📜">Top Policy 📜</option>
                            </select>
                          </div>
                          <div className="flex gap-1">
                            <p.MentionInput placeholder="Feedback reply..." value={p.replyTextMap[idea.id] || ""} onChange={(v) => p.setReplyTextMap({ ...p.replyTextMap, [idea.id]: v })} names={p.mentionNames} onEnter={() => p.handleReplyToIdea(idea.id)} className="text-[11px] px-2 py-1 border rounded bg-white" />
                            <button onClick={() => p.handleReplyToIdea(idea.id)} className="bg-emerald-600 text-white text-[11px] px-2 py-1 rounded">Reply</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 text-sm pb-3 border-b mb-3 flex items-center gap-2"><HelpCircle className="w-4 h-4 text-indigo-600" /> Student Questions ({probQuestions.length})</h3>
        <div className="space-y-3">
          {probQuestions.map((pc) => (
            <div key={pc.id} className="p-3 rounded-xl bg-indigo-50/60 border text-xs space-y-2">
              <div className="flex justify-between"><span className="font-bold text-indigo-950">{pc.studentName}</span><span className="text-[10px] text-slate-400">{pc.time}</span></div>
              <p>{pc.text}</p>
              <div className="flex gap-1">
                <p.MentionInput placeholder="Reply to student..." value={p.replyTextMap[pc.id] || ""} onChange={(v) => p.setReplyTextMap({ ...p.replyTextMap, [pc.id]: v })} names={p.mentionNames} onEnter={() => p.handleReplyToComment(pc.id)} className="text-[11px] px-2 py-1 border rounded bg-white" />
                <button onClick={() => p.handleReplyToComment(pc.id)} className="bg-indigo-600 text-white text-[11px] px-2 py-1 rounded">Reply</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
