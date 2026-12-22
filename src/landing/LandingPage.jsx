import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { Sun, Moon, ThumbsUp } from "lucide-react";
import { FeedbackWall } from "./FeedbackWall";

// Deploy ke baad .env mein VITE_PUBLIC_URL=https://your-site.web.app rakh sakte hain
const SITE = import.meta.env.VITE_PUBLIC_URL || window.location.origin + window.location.pathname;
const FEEDBACK_URL = SITE.replace(/\/$/, "") + "/#feedback";

const STEPS = [
  ["Teacher posts a problem", "One question for the class, with an optional deadline."],
  ["Students add ideas", "Ideas appear as notes. Classmates vote and comment."],
  ["Similar ideas group up", "Ideas with shared keywords are clustered for review."],
  ["Best ideas move forward", "The teacher rates them, gives feedback and assigns next steps."],
];
const NOTES = [
  ["Put refill stations near the canteen", 12, "bg-yellow-200 -rotate-3"],
  ["Reward the class that wastes the least", 8, "bg-rose-200 rotate-2 ml-10"],
  ["Student team to check bins weekly", 5, "bg-sky-200 -rotate-1 ml-3"],
];
const btn = "px-5 py-3 rounded-xl font-bold text-sm";
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export default function LandingPage({ theme, setTheme }) {
  return (
    <div className="app-shell min-h-screen">
      <header className="sticky top-0 z-20 bg-slate-900 text-white">
        <nav className="w-full px-4 py-3 flex items-center gap-4 text-sm font-bold">
          <span className="text-base font-extrabold mr-auto">Class<span className="text-orange-500">Brainstorm</span></span>
          <button onClick={() => scrollTo("how")} className="hidden md:block">How it works</button>
          <button onClick={() => scrollTo("feedback")} className="hidden md:block">Feedback</button>
          <a href="#login">Log in</a>
          <a href="#signup" className="bg-orange-600 px-3 py-2 rounded-lg">Sign up</a>
          <button onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} aria-label="Toggle theme" className="p-2 rounded-lg border border-slate-700 bg-slate-800">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </nav>
      </header>

      <section className="dot-grid-bg">
        <div className="max-w-6xl mx-auto px-4 py-20 md:py-28 grid md:grid-cols-2 gap-14 items-center">
          <div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">Every idea in class, on one board.</h1>
            <p className="mt-5 text-lg muted max-w-md">Teachers ask a question. Students share, vote and discuss. The best ideas turn into real tasks.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#signup" className={`${btn} bg-orange-600 text-white`}>Create account</a>
              <a href="#login" className={`${btn} border-2`}>Log in</a>
            </div>
          </div>
          <div className="max-w-sm w-full mx-auto">
            <p className="font-bold mb-5">“How can we cut plastic waste at school?”</p>
            {NOTES.map(([text, votes, cls]) => (
              <div key={text} className={`idea-note w-64 p-4 mb-3 rounded-lg shadow-lg text-slate-900 ${cls}`}>
                <p className="text-sm font-semibold">{text}</p>
                <p className="mt-3 text-xs flex items-center gap-1"><ThumbsUp className="w-3 h-3" /> {votes}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="max-w-6xl mx-auto px-4 py-20 scroll-mt-16">
        <h2 className="text-3xl font-extrabold mb-10">How it works</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t-4 border-orange-500 pt-4">
              <h3 className="font-bold">{i + 1}. {title}</h3>
              <p className="mt-2 text-sm muted">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-16 grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-xl font-bold">For students</h3>
            <p className="mt-2 muted">Post ideas, make groups, ask questions and see your place on the leaderboard.</p>
          </div>
          <div>
            <h3 className="text-xl font-bold">For teachers</h3>
            <p className="mt-2 muted">Manage problems, track participation, review idea clusters and export reports.</p>
          </div>
        </div>
      </section>

      <section id="feedback" className="max-w-6xl mx-auto px-4 py-20 border-t scroll-mt-16">
        <div className="flex flex-col md:flex-row gap-10 items-center justify-between mb-12">
          <div className="max-w-md">
            <h2 className="text-3xl font-extrabold">Tell us what you think</h2>
            <p className="mt-3 muted">Scan the code with your phone and write your thought. It appears below right away, for everyone to see.</p>
            <a href="#feedback" className="inline-block mt-4 font-bold underline">Or write it here</a>
          </div>
          <div className="p-4 rounded-2xl border-2" style={{ background: "#fff" }}>
            <QRCodeSVG value={FEEDBACK_URL} size={200} marginSize={1} />
          </div>
        </div>
        <FeedbackWall />
      </section>

      <footer className="bg-slate-900 text-slate-300 text-sm">
        <div className="max-w-6xl mx-auto px-4 py-12 grid gap-8 sm:grid-cols-3">
          <div>
            <p className="text-base font-extrabold text-white">Class<span className="text-orange-500">Brainstorm</span></p>
            <p className="mt-2">Share ideas together.</p>
          </div>
          <div className="flex flex-col items-start gap-2">
            <h3 className="font-bold text-white">Explore</h3>
            <button onClick={() => scrollTo("how")}>How it works</button>
            <button onClick={() => scrollTo("feedback")}>Feedback</button>
          </div>
          <div className="flex flex-col items-start gap-2">
            <h3 className="font-bold text-white">Account</h3>
            <a href="#login">Log in</a>
            <a href="#signup">Sign up</a>
            <a href="mailto:t.teacher@gmail.com?subject=ClassBrainstorm%20help">Help and support</a>
          </div>
        </div>
        <p className="border-t border-slate-700 text-center text-xs py-4">© {new Date().getFullYear()} ClassBrainstorm</p>
      </footer>
    </div>
  );
}