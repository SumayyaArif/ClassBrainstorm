import React, { useEffect, useState } from "react";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { addItem } from "../firebase/db";

const COLORS = ["bg-yellow-200", "bg-rose-200", "bg-sky-200", "bg-emerald-200"];

export function FeedbackForm() {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await addItem("feedback", { name: name.trim() || "Anonymous", text: text.trim() });
      setText("");
      setStatus("Sent. Your thought is now on the wall.");
    } catch {
      setStatus("Could not send. Please try again.");
    }
    setSending(false);
  };

  return (
    <form onSubmit={send} className="space-y-2 w-full">
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Your name (optional)" className="field w-full px-3 py-2 text-base" />
      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={200} rows={3} required placeholder="What do you think?" className="field w-full px-3 py-2 text-base" />
      <button disabled={sending} className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold disabled:opacity-60">{sending ? "Sending…" : "Send feedback"}</button>
      <p role="status" className="text-sm muted">{status}</p>
    </form>
  );
}

export function FeedbackWall() {
  const [items, setItems] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => onSnapshot(
    query(collection(db, "feedback"), orderBy("createdAt", "desc"), limit(30)),
    (snap) => { setFailed(false); setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); },
    () => setFailed(true)
  ), []);

  if (failed) return <p className="muted text-sm">Feedback could not be loaded.</p>;
  if (!items.length) return <p className="muted text-sm">No feedback yet. Be the first to share.</p>;
  return (
    <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
      {items.map((f, i) => (
        <div key={f.id} className={`idea-note break-inside-avoid mb-4 p-4 rounded-lg shadow-sm break-words text-slate-900 ${COLORS[i % 4]}`}>
          <p className="text-sm font-medium">{f.text}</p>
          <p className="text-xs mt-2 opacity-70">{f.name}</p>
        </div>
      ))}
    </div>
  );
}

export default function FeedbackPage() {
  return (
    <main className="app-shell min-h-screen p-5">
      <div className="max-w-md mx-auto space-y-6">
        <h1 className="text-2xl font-extrabold">Share your feedback</h1>
        <FeedbackForm />
        <FeedbackWall />
        <a href="#" className="block text-sm font-bold underline">About ClassBrainstorm</a>
      </div>
    </main>
  );
}