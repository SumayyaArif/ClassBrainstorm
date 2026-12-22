import React, { useState, useEffect } from 'react';
import {
    Lightbulb,
    Flame,
    Plus,
    Mail,
    Lock,
    User,
    HelpCircle,
    AlertCircle,
    Loader2,
    Sun,
    Moon
} from 'lucide-react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase';
import { setItem } from '../firebase/db';

// Sirf ek hi teacher allowed hai
const TEACHER_EMAIL = 't.teacher@gmail.com';

const CARD_THEMES = [
    { bg: 'bg-amber-100/90', border: 'border-amber-200/80', btnBg: 'bg-amber-200/70', btnHover: 'hover:bg-amber-300/80', btnText: 'text-amber-900', fireColor: 'text-amber-600', badgeText: 'text-amber-900/80', borderSep: 'border-amber-200/60' },
    { bg: 'bg-rose-100/90', border: 'border-rose-200/80', btnBg: 'bg-rose-200/70', btnHover: 'hover:bg-rose-300/80', btnText: 'text-rose-900', fireColor: 'text-rose-600', badgeText: 'text-rose-900/80', borderSep: 'border-rose-200/60' },
    { bg: 'bg-sky-100/90', border: 'border-sky-200/80', btnBg: 'bg-sky-200/70', btnHover: 'hover:bg-sky-300/80', btnText: 'text-sky-900', fireColor: 'text-sky-600', badgeText: 'text-sky-900/80', borderSep: 'border-sky-200/60' },
    { bg: 'bg-emerald-100/90', border: 'border-emerald-200/80', btnBg: 'bg-emerald-200/70', btnHover: 'hover:bg-emerald-300/80', btnText: 'text-emerald-900', fireColor: 'text-emerald-600', badgeText: 'text-emerald-900/80', borderSep: 'border-emerald-200/60' }
];

/* Email validation helpers */
const GENERAL_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_EMAIL_REGEX = /^s\.[a-zA-Z0-9][a-zA-Z0-9._%+-]*@gmail\.com$/;

export default function Login({ onLogin, theme, setTheme, initialMode = 'signin' }) {
    const [authMode, setAuthMode] = useState(initialMode);
    const [notes, setNotes] = useState(() => {
        try { return JSON.parse(localStorage.getItem('cb_preview_notes')) || []; } catch { return []; }
    });
    useEffect(() => {
        try { localStorage.setItem('cb_preview_notes', JSON.stringify(notes)); } catch {}
    }, [notes]);
    const [newNoteText, setNewNoteText] = useState('');
    const [toastMessage, setToastMessage] = useState(null);
    const [toastType, setToastType] = useState('info');
    const [loading, setLoading] = useState(false);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const showToast = (msg, type = 'info') => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 3500);
    };

    const handleUpvote = (id) => {
        setNotes(prev => prev.map(note => note.id === id ? { ...note, votes: note.votes + 1 } : note));
        showToast("Note upvoted!");
    };

    const handleAddNote = (e) => {
        e.preventDefault();
        if (!newNoteText.trim()) return showToast("Please enter an idea first!", 'error');

        const randomRotation = ['-rotate-1', 'rotate-1', '-rotate-2', 'rotate-2'][Math.floor(Math.random() * 4)];
        const randomTheme = Math.floor(Math.random() * CARD_THEMES.length);

        setNotes(prev => [...prev, { id: Date.now(), text: newNoteText.trim(), author: "You", votes: 1, rotation: randomRotation, themeIdx: randomTheme }]);
        setNewNoteText('');
        showToast("Idea posted to board!");
    };

    // real password reset through Firebase Auth
    const handleForgot = async (e) => {
        e.preventDefault();
        const v = validateEmail(email);
        if (!v.ok) return showToast("Type your email in the field above first, then tap Forgot?", 'error');
        try {
            await sendPasswordResetEmail(auth, v.email);
            showToast(`Password reset link sent to ${v.email}`);
        } catch (err) {
            showToast(err.code === 'auth/user-not-found' ? "No account found with this email." : (err.message || "Could not send the reset email."), 'error');
        }
    };

    /* Validate email — sirf ek teacher allowed + student Gmail pattern */
    const validateEmail = (rawEmail) => {
        const email = rawEmail.trim().toLowerCase();

        if (!email) return { ok: false, msg: "Please enter your email address." };

        if (!GENERAL_EMAIL_REGEX.test(email)) {
            return { ok: false, msg: "Please enter a valid email address (e.g. name@gmail.com)." };
        }

        // Must be a Gmail address
        if (!email.endsWith('@gmail.com')) {
            return { ok: false, msg: "Email must be a Gmail address ending with '@gmail.com'." };
        }

        // Local part before @
        const localPart = email.split('@')[0];

        // Must start with 't.' (teacher) or 's.' (student)
        if (!localPart.startsWith('t.') && !localPart.startsWith('s.')) {
            return { ok: false, msg: "Incorrect email!\n Check your email." };
        }

        // TEACHER: sirf ek hi teacher account allowed
        if (localPart.startsWith('t.')) {
            if (email !== TEACHER_EMAIL) {
                return {
                    ok: false,
                    msg: "Incorrect email!\n Check your email."
                };
            }
            return { ok: true, email, role: 'teacher' };
        }

        // STUDENT: strict pattern s.<something>@gmail.com
        if (!STUDENT_EMAIL_REGEX.test(email)) {
            return {
                ok: false,
                msg: "Student email format is invalid. Use 's.name@gmail.com' with only letters, numbers, dots, +, -, or _."
            };
        }

        return { ok: true, email, role: 'student' };
    };

    // FIREBASE AUTH LOGIC
    const handleSubmit = async (e) => {
        e.preventDefault();

        const validation = validateEmail(email);
        if (!validation.ok) {
            return showToast(validation.msg, 'error');
        }

        const cleanEmail = validation.email;
        const role = validation.role;

        if (password.length < 6) {
            return showToast("Password must be at least 6 characters long.", 'error');
        }

        setLoading(true);
        try {
            let userCred;

            if (authMode === 'signup') {
                userCred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
                const finalName = fullName.trim() || (role === 'teacher' ? 'Teacher' : 'Student');

                await setItem('users', userCred.user.uid, {
                    name: finalName,
                    email: cleanEmail,
                    role: role
                });

                showToast("Account created successfully! 🎉");
                onLogin({ uid: userCred.user.uid, email: cleanEmail, name: finalName, role });
            } else {
                userCred = await signInWithEmailAndPassword(auth, cleanEmail, password);

                const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
                let userName = fullName.trim() || (role === 'teacher' ? 'Teacher User' : 'Student User');
                if (userDoc.exists()) {
                    userName = userDoc.data().name;
                }

                showToast("Logged in successfully! ✅");
                onLogin({ uid: userCred.user.uid, email: cleanEmail, name: userName, role });
            }
        } catch (err) {
            console.error(err);
            let errorMsg = err.message;
            if (err.code === 'auth/email-already-in-use') errorMsg = "This email is already registered. Please sign in instead.";
            if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') errorMsg = "Incorrect email or password.";
            if (err.code === 'auth/weak-password') errorMsg = "Password must be at least 6 characters long.";
            if (err.code === 'auth/invalid-email') errorMsg = "The email address is not valid.";

            showToast(errorMsg, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between selection:bg-orange-100 relative">
            {toastMessage && (
                <div className={`fixed top-5 right-5 text-xs font-semibold px-4 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2 animate-bounce ${toastType === 'error' ? 'bg-red-600 text-white' : 'bg-slate-900 text-white'}`}>
                    {toastType === 'error' && <AlertCircle className="w-4 h-4" />}
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Header */}
            <header className="w-full py-4 px-6 md:px-10 flex justify-between items-center z-30 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                <a href="#" title="Back to home" className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center text-white shadow-sm">
                        <Lightbulb className="w-5 h-5 fill-white/20" />
                    </div>
                    <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                        Class<span className="text-orange-600">Brainstorm</span>
                    </span>
                </a>
                <div className="flex items-center gap-4">
                    {setTheme && (
                        <button type="button" onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))} title="Toggle Light/Dark Mode" className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700">
                            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
                        </button>
                    )}
                    <a href={`mailto:${TEACHER_EMAIL}?subject=ClassBrainstorm%20help`} className="text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5" /> <span>Help & Support</span>
                </a>
                </div>
            </header>

            <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 w-full max-w-[1500px] mx-auto">
                {/* Left Side: Idea Board */}
                <section className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center border-r border-slate-200/80 dark:border-slate-800 relative overflow-hidden bg-[radial-gradient(#cbd5e1_1.5px,transparent_1.5px)] dark:bg-[radial-gradient(#334155_1.5px,transparent_1.5px)] [background-size:22px_22px]">
                    <div className="max-w-xl mb-6">
                        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Every idea, <span className="text-orange-600 underline decoration-wavy decoration-orange-500 underline-offset-4">one shared board.</span>
                        </h1>
                    </div>

                    <div className="relative min-h-[340px] flex flex-col justify-center">
                        {notes.length === 0 && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">No notes yet. Post a quick idea below. Notes here are saved only in this browser; class ideas live inside your class after you sign in.</p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
                            {notes.map((note) => {
                                const theme = CARD_THEMES[note.themeIdx % CARD_THEMES.length];
                                return (
                                    <div key={note.id} onClick={() => handleUpvote(note.id)} className={`idea-note ${theme.bg} border ${theme.border} ${note.rotation} p-4 rounded-2xl flex flex-col justify-between h-36 cursor-pointer transition-all duration-200 ease-in-out hover:-translate-y-1 hover:scale-[1.02] hover:rotate-0 hover:shadow-lg hover:z-20 shadow-sm`}>
                                        <p className="font-semibold text-slate-800 text-sm leading-snug">"{note.text}"</p>
                                        <div className={`flex items-center justify-between text-xs pt-2 border-t ${theme.borderSep}`}>
                                            <span className={`font-bold ${theme.badgeText}`}>{note.author}</span>
                                            <button type="button" onClick={(e) => { e.stopPropagation(); handleUpvote(note.id); }} className={`flex items-center gap-1 font-bold ${theme.btnText} ${theme.btnBg} ${theme.btnHover} px-2.5 py-1 rounded-lg transition-colors`}>
                                                <Flame className={`w-3.5 h-3.5 fill-current ${theme.fireColor}`} /> <span>{note.votes} votes</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <form onSubmit={handleAddNote} className="mt-6 flex gap-2 items-center bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm max-w-md">
                            <input type="text" value={newNoteText} onChange={(e) => setNewNoteText(e.target.value)} placeholder="Post a quick idea to the board..." className="bg-transparent border-none text-xs px-3 py-1.5 focus:outline-none w-full text-slate-700 dark:text-slate-100 placeholder-slate-400" />
                            <button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95">
                                <Plus className="w-3.5 h-3.5" /> <span>Post Note</span>
                            </button>
                        </form>
                    </div>
                </section>

                {/* Right Side: Authentication */}
                <section className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-center bg-white dark:bg-slate-900">
                    <div className="w-full max-w-sm mx-auto space-y-6">
                        {/* Tab Switcher */}
                        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700 text-xs font-semibold">
                            <button type="button" onClick={() => setAuthMode('signin')} className={`flex-1 py-2 rounded-lg transition-all text-center ${authMode === 'signin' ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-700 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold'}`}>Sign In</button>
                            <button type="button" onClick={() => setAuthMode('signup')} className={`flex-1 py-2 rounded-lg transition-all text-center ${authMode === 'signup' ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-700 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold'}`}>Sign Up</button>
                        </div>

                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{authMode === 'signin' ? 'Sign in to your board' : 'Create your account'}</h2>
                            <p className="text-xs text-slate-500 mt-1">
                                Students use <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded font-mono text-orange-600">s.name@gmail.com</code>. Teacher uses <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded font-mono text-orange-600">t.teacher@gmail.com</code> only.
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {authMode === 'signup' && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">Full Name</label>
                                    <div className="relative">
                                        <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                                        <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors" />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">School or institutional email</label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="s.name@gmail.com or t.teacher@gmail.com" className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors" />
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Password</label>
                                    {authMode === 'signin' && (
                                        <a href="#forgot" onClick={handleForgot} className="text-xs font-semibold text-orange-600 hover:underline">Forgot?</a>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors" />
                                </div>
                            </div>

                            <button type="submit" disabled={loading} className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-sm transition-all shadow-md active:scale-95 mt-2 disabled:opacity-70 flex justify-center items-center gap-2">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                {loading ? 'Processing...' : (authMode === 'signin' ? 'Sign In' : 'Create Account')}
                            </button>
                        </form>
                    </div>
                </section>
            </main>
        </div>
    );
}