import * as XLSX from "xlsx";

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "is", "are", "with", "that", "this",
  "it", "be", "we", "can", "by", "at", "as", "from", "have", "has", "should", "will", "our", "your",
  "their", "they", "them", "more", "use", "using", "also", "so", "do", "not", "but", "if", "then"
]);

export const DEFAULT_TAG = "General";
export const TAG_BOOST = 0.1;

/* Single source of truth for "how are ideas clustered" (shown in the Teacher UI + Excel export) */
export const CLUSTERING_CRITERIA = {
  method: "Keyword overlap (Jaccard similarity) + tag boost",
  steps: [
    "Each idea's text is lower-cased, punctuation is removed, common stop words (the, and, is, ...) are dropped and plural words are reduced (e.g. 'bottles' → 'bottle').",
    "Two ideas are compared by Jaccard similarity = (shared keywords) ÷ (all unique keywords of both ideas).",
    `If both ideas carry the same specific tag (anything other than "${DEFAULT_TAG}") a +${TAG_BOOST * 100}% boost is added.`,
    "Ideas are taken one by one: the first unclustered idea becomes the cluster's seed and every other unclustered idea whose similarity with the seed is ≥ the chosen threshold joins that cluster.",
    "Threshold presets: Loose = 25%, Balanced = 35%, Strict = 50%. Clusters of 2+ ideas are marked 'Similar'."
  ],
  description:
    "Ideas are grouped when normalized keyword overlap (excluding stop words) meets the similarity threshold; matching specific tags add a small boost."
};

const stem = (w) => {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
};

export const tokenize = (text = "") =>
  new Set(
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
      .map(stem)
  );

export const textSimilarity = (a, b, tagA = "", tagB = "") => {
  if (typeof a !== "string" || typeof b !== "string") return 0;
  const wordsA = tokenize(a);
  const wordsB = tokenize(b);
  if (!wordsA.size || !wordsB.size) return 0;
  const inter = [...wordsA].filter((x) => wordsB.has(x)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  const jaccard = union ? inter / union : 0;
  const tagBonus = tagA && tagB && tagA === tagB && tagA !== DEFAULT_TAG ? TAG_BOOST : 0;
  return Math.min(1, jaccard + (jaccard > 0 ? tagBonus : 0));
};

/* Keywords that appear in at least 2 ideas of a cluster ("why they were grouped") */
export const getSharedKeywords = (items = [], limit = 5) => {
  const freq = {};
  items.forEach((i) => tokenize(i.content).forEach((w) => { freq[w] = (freq[w] || 0) + 1; }));
  return Object.entries(freq)
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
};

export const buildAISummary = (activeProblem, ideas) => {
  const relevant = ideas.filter((i) => i.problemId === activeProblem?.id);
  const tagCounts = {};
  relevant.forEach((i) => {
    const t = i.tag || DEFAULT_TAG;
    tagCounts[t] = (tagCounts[t] || 0) + 1;
  });
  const toThemes = (counts) =>
    Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({
        tag,
        count,
        pct: relevant.length ? Math.round((count / relevant.length) * 100) : 0
      }));
  let topThemes;
  if (Object.keys(tagCounts).some((t) => t !== DEFAULT_TAG)) {
    topThemes = toThemes(tagCounts);
  } else {
    // every idea carries the default tag -> real themes come from keywords shared by 2+ ideas
    const kw = {};
    relevant.forEach((i) => tokenize(i.content).forEach((w) => { kw[w] = (kw[w] || 0) + 1; }));
    topThemes = toThemes(Object.fromEntries(Object.entries(kw).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5)));
  }
  const keySolutions = [...relevant]
    .sort((a, b) => ((b.votes || 0) + (b.rating || 0) * 2) - ((a.votes || 0) + (a.rating || 0) * 2))
    .slice(0, 3);
  const duplicates = [];
  for (let i = 0; i < relevant.length; i++) {
    for (let j = i + 1; j < relevant.length; j++) {
      const sim = textSimilarity(relevant[i].content, relevant[j].content, relevant[i].tag, relevant[j].tag);
      if (sim >= 0.4) {
        duplicates.push({ idea1: relevant[i], idea2: relevant[j], similarity: Math.round(sim * 100) });
      }
    }
  }
  return {
    problemTitle: activeProblem?.title || "Problem",
    totalIdeas: relevant.length,
    totalVotes: relevant.reduce((sum, i) => sum + (i.votes || 0), 0),
    topThemes,
    keySolutions,
    duplicates
  };
};

export const exportPdfReport = ({ currentUser, activeProblem, groups, students, ideas }) => {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`
    <html><head><title>ClassBrainstorm Report</title></head><body style="font-family:Arial;padding:32px">
      <h1>CLASSBRAINSTORM REPORT</h1>
      <p><strong>Date:</strong> ${new Date().toLocaleDateString()} | <strong>Instructor:</strong> ${currentUser?.name || "Teacher"}</p>
      <p><strong>Problem:</strong> ${activeProblem?.title || "—"} | <strong>Groups:</strong> ${groups.length} | <strong>Students:</strong> ${students.length} | <strong>Ideas:</strong> ${ideas.length}</p>
    </body></html>
  `);
  win.document.close();
  win.print();
};

export const exportExcelWorkbook = ({
  currentUser, role, visibleProblems, problems, groups, students, ideas,
  developments, problemComments, announcements, leaderboardData, participationData,
  clusteredIdeasByProblem = {}, clusterSimilarityMap, totalSimilarClusters, DEVELOPMENT_STAGES, isProblemOwner
}) => {
  const wb = XLSX.utils.book_new();
  const stageLabel = (k) => {
    const s = DEVELOPMENT_STAGES.find((x) => x.key === k);
    return s ? `${s.emoji} ${s.label}` : "—";
  };

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
    { Metric: "Generated By", Value: currentUser?.name || "Teacher" },
    { Metric: "Role", Value: role },
    { Metric: "Problems", Value: visibleProblems.length },
    { Metric: "Groups", Value: groups.length },
    { Metric: "Students", Value: students.length },
    { Metric: "Ideas", Value: ideas.length },
    { Metric: "Similar Clusters", Value: totalSimilarClusters },
    { Metric: "Tasks", Value: developments.length },
    { Metric: "Clustering Method", Value: CLUSTERING_CRITERIA.method }
  ]), "📊 Overview");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(visibleProblems.map((p, i) => ({
    "#": i + 1, Title: p.title, Expiry: p.deadline || "No Expiry", Owner: p.teacherName || "Teacher", CanManage: isProblemOwner(p) ? "Yes" : "No"
  }))), "🎯 Problems");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ideas.map((i, idx) => ({
    "#": idx + 1,
    Problem: problems.find((p) => p.id === i.problemId)?.title || i.problemId,
    Student: i.studentName,
    Group: i.groupName || "—",
    Content: i.content,
    Votes: i.votes || 0,
    Rating: i.rating || 0,
    Badge: i.badge || "—",
    SimilarTo: (clusterSimilarityMap[i.id]?.similarTo || []).map((x) => x.name).join(", ") || "—"
  }))), "💡 Ideas");

  const clusterRows = [];
  Object.entries(clusteredIdeasByProblem).forEach(([probId, clusters]) => {
    const title = problems.find((p) => p.id === probId)?.title || probId;
    clusters.forEach((c, idx) => clusterRows.push({
      Problem: title,
      Cluster: idx + 1,
      Ideas: c.items.length,
      SharedKeywords: (c.keywords || []).join(", ") || "—",
      AvgSimilarity: c.items.length > 1 ? `${Math.round((c.avgSimilarity || 0) * 100)}%` : "—",
      Students: c.items.map((i) => i.studentName).join(", ")
    }));
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clusterRows), "🧩 Clusters");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(developments.map((d, idx) => ({
    "#": idx + 1, Stage: stageLabel(d.stage), Group: d.groupName || "Whole Class", Note: d.note || "—", Deadline: d.deadline || "—"
  }))), "🚀 Tasks");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(leaderboardData.map((s, idx) => ({
    Rank: idx + 1, Student: s.name, Score: s.score, Ideas: s.ideasCount || 0, Streak: s.streak || 0
  }))), "🏆 Leaderboard");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(participationData.map((s) => ({
    Student: s.name, Status: `${s.status.emoji} ${s.status.label}`, Score: s.pScore, LastActive: s.lastActive
  }))), "📈 Participation");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(problemComments.map((pc) => ({
    Student: pc.studentName, Question: pc.text, TeacherReply: pc.teacherReply || "—", Time: pc.time
  }))), "❓ Questions");

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(announcements.map((a, idx) => ({
    "#": idx + 1, Title: a.title, Content: a.content, Time: a.time
  }))), "📢 Announcements");

  const filename = `ClassBrainstorm_FullReport_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
};