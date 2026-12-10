import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Sparkles,
  ArrowRight,
  Brain,
  Terminal,
  BookOpen,
  Mic,
  Copy,
  Check,
  FileText,
  ClipboardList,
  Trophy,
  Shield,
  Code2,
  Briefcase
} from "lucide-react";
import { motion } from "framer-motion";
import {
  Button,
  Card,
  Badge,
  Kbd
} from "../components/ui";

const PLATFORM_PILLARS = [
  {
    title: "Coding Lab — No-AI Muscle Memory",
    badge: "Daily 15m Arena",
    icon: Terminal,
    iconClass: "text-emerald-400",
    to: "/coding-lab",
    desc: "Rebuild raw coding syntax after vibe coding. Create custom Stacks, upload 500+ tasks via `.md` files, convert AI snippets with Vibe-to-Practice, and code in a paste-disabled editor."
  },
  {
    title: "ATS Resume Studio (.PDF & .DOCX)",
    badge: "0–100 Shortlist Audit",
    icon: FileText,
    iconClass: "text-amber-300",
    to: "/resume-builder",
    desc: "Keep one Master Resume and clone role variants (MERN, React, Node). Run 0–100 shortlist audits, rewrite weak bullets, inspect ATS Bot plain-text view, copy Naukri/LinkedIn Portal fields, and export `.docx` or 1-page `.pdf`."
  },
  {
    title: "Job Tracker & Apply Kit",
    badge: "Callback Analytics",
    icon: ClipboardList,
    iconClass: "text-sky-400",
    to: "/apply-kit?tab=tracker",
    desc: "Log applications across Naukri, LinkedIn, Indeed, Glassdoor, Career Pages & Gmail with 1-paste JD skill extraction, Full-Time/WFH/Hybrid filters, Resume Variant callback %, Quick Vault links, and HR call scripts."
  },
  {
    title: "Due-Only Sprint & Tech Q&A Hub",
    badge: "Anki Spaced Recall",
    icon: Brain,
    iconClass: "text-indigo-400",
    to: "/interview/sprint",
    desc: "250+ high-yield MERN questions with bilingual concepts, voice mock rounds, and a daily 15-question Due-Only Sprint powered by Again / Hard / Good / Easy intervals."
  },
  {
    title: "Self-Intro, English, Calm & War-Room",
    badge: "5s Anti-Freeze",
    icon: Shield,
    iconClass: "text-rose-400",
    to: "/calm-interview",
    desc: "Generate 30s/60s resume intros, polish spoken sentences across 50 topics, train with a 5-second anti-freeze simulator, and generate 15-minute pre-call War-Room cheat sheets."
  },
  {
    title: "Library, Roadmaps & Trophy Cabinet",
    badge: "Bronze → Platinum",
    icon: Trophy,
    iconClass: "text-yellow-300",
    to: "/profile",
    desc: "Read PDFs/Markdown with highlights & bookmarks, track 30-day Roadmaps & spaced flashcards, unlock 20 real-progress Bronze/Silver/Gold/Platinum prizes, and read the built-in Marathi/English Help Guide."
  }
];

export const LandingPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const sampleQuestion = {
    category: "JAVASCRIPT RUNTIME",
    title: "Explain the difference between Microtasks and Macrotasks in the Node.js Event Loop.",
    code: `console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
process.nextTick(() => console.log('4'));
console.log('5');
// Expected Output: 1, 5, 4, 3, 2`,
    explanation:
      "Microtasks (process.nextTick, Promise callbacks) run immediately after the current operation finishes and before the event loop advances to the next phase (Timers, Poll, Check).",
    keywords: ["process.nextTick", "Microtask Queue", "Call Stack", "Macrotask (Timers)"]
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(sampleQuestion.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 flex flex-col justify-between selection:bg-indigo-500/30 selection:text-white font-sans antialiased">
      {/* 1. Hero Section */}
      <section className="relative pt-10 pb-14 sm:pt-16 sm:pb-20 lg:pt-24 lg:pb-28 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-8">
          {/* Top Status Pill */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">
                STUDYFLOW // FULL-STACK MERN CAREER &amp; STUDY OS
              </span>
            </div>
          </motion.div>

          {/* Main Hero Heading */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-4"
          >
            <h1 className="text-3xl sm:text-5xl lg:text-7xl font-bold tracking-tight text-white max-w-5xl mx-auto leading-[1.08]">
              Code Without AI Crutches.{" "}
              <span className="text-zinc-400">
                Shortlist Faster &amp; Crack Interviews.
              </span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-zinc-400 max-w-2xl mx-auto font-normal leading-relaxed">
              StudyFlow unites a No-AI Coding Lab (`500+ .md tasks`), Spaced-Repetition Interview Sprints, English &amp; Calm Voice Coaching, ATS `.docx`/`.pdf` Resume Studio, Job Tracker analytics, and Bronze-to-Platinum progress trophies in one dark-mode cockpit.
            </p>
          </motion.div>

          {/* Action CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
          >
            <Button
              variant="primary"
              size="lg"
              icon={ArrowRight}
              onClick={() => navigate(user ? "/dashboard" : "/register")}
              className="w-full sm:w-auto h-11 px-6 text-sm"
            >
              {user ? "Open Dev Dashboard" : "Launch Workspace Free"}
            </Button>

            <Button
              variant="secondary"
              size="lg"
              icon={Terminal}
              onClick={() => navigate(user ? "/coding-lab" : "/login")}
              className="w-full sm:w-auto h-11 px-6 text-sm"
            >
              {user ? "Open Daily 15m Arena" : "Sign In to StudyFlow"}
            </Button>
          </motion.div>

          {/* Quick Feature Badges Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-mono text-zinc-400">
            <span className="px-2.5 py-1 rounded bg-[#0E1015] border border-white/[0.08] inline-flex items-center gap-1.5">
              <Code2 size={12} className="text-emerald-400" /> No-Paste Coding Lab
            </span>
            <span className="px-2.5 py-1 rounded bg-[#0E1015] border border-white/[0.08] inline-flex items-center gap-1.5">
              <FileText size={12} className="text-amber-300" /> ATS .DOCX &amp; 1-Page PDF
            </span>
            <span className="px-2.5 py-1 rounded bg-[#0E1015] border border-white/[0.08] inline-flex items-center gap-1.5">
              <Briefcase size={12} className="text-sky-400" /> JD Tracker + Portal Sync
            </span>
            <span className="px-2.5 py-1 rounded bg-[#0E1015] border border-white/[0.08] inline-flex items-center gap-1.5">
              <Mic size={12} className="text-indigo-400" /> Spoken English &amp; Calm Sim
            </span>
            <span className="px-2.5 py-1 rounded bg-[#0E1015] border border-white/[0.08] inline-flex items-center gap-1.5">
              <Trophy size={12} className="text-yellow-300" /> Bronze → Platinum Prizes
            </span>
          </div>

          {/* Interactive Hero Showcase Terminal (MacOS / Warp Style) */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="pt-8 max-w-4xl mx-auto text-left"
          >
            <div className="rounded-lg border border-white/[0.1] bg-[#0E1015] shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden">
              {/* Window Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 bg-[#08090C] border-b border-white/[0.06]">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56] opacity-80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e] opacity-80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f] opacity-80 shrink-0" />
                  <span className="ml-1 sm:ml-2 text-[11px] font-mono text-zinc-400 font-medium truncate">
                    studyflow-drill ~ node-event-loop.ts
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="accent" size="sm">Active Recall Drill</Badge>
                  <button
                    onClick={handleCopyCode}
                    className="p-1 rounded text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                    title="Copy code"
                  >
                    {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  </button>
                </div>
              </div>

              {/* Terminal Body */}
              <div className="p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="warning" size="sm">{sampleQuestion.category}</Badge>
                  <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-zinc-500">
                    <span>Press</span>
                    <Kbd>Space</Kbd>
                    <span>to reveal benchmark answer</span>
                  </div>
                </div>

                <h3 className="text-base sm:text-lg font-semibold text-zinc-100 leading-snug">
                  {sampleQuestion.title}
                </h3>

                <pre className="p-3.5 rounded-md bg-[#08090C] border border-white/[0.06] text-xs font-mono text-zinc-300 leading-relaxed overflow-x-auto">
                  <code>{sampleQuestion.code}</code>
                </pre>

                {/* Model Answer Preview Box */}
                <div className="p-3.5 sm:p-4 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-mono text-zinc-400">
                    <span className="flex items-center gap-1.5 text-zinc-300 font-medium">
                      <Sparkles size={13} className="text-indigo-400 shrink-0" />
                      <span>Benchmark Interview Answer</span>
                    </span>
                    <span className="text-emerald-400 font-semibold">Senior Interview Standard</span>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-sans">
                    {sampleQuestion.explanation}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {sampleQuestion.keywords.map((kw, i) => (
                      <Badge key={i} variant="accent" size="sm">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Spaced Repetition Keyboard Pill */}
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-2 border-t border-white/[0.06] text-[11px] sm:text-xs font-mono text-zinc-400">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="flex items-center gap-1.5">
                      <Kbd>1</Kbd> <span className="text-rose-400 font-semibold">Again</span> (Tomorrow)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Kbd>2</Kbd> <span className="text-amber-400 font-semibold">Good</span> (3 Days)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Kbd>3</Kbd> <span className="text-emerald-400 font-semibold">Mastered</span> (7 Days)
                    </span>
                  </div>

                  <span className="text-zinc-500 hidden sm:inline">Self-Study Mode Active</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Complete 6-Pillar StudyFlow OS Capabilities */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-2">
          <Badge variant="accent">16 Integrated Modules</Badge>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
            Built for Every Stage of a MERN Developer&apos;s Job Hunt
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl mx-auto">
            From daily manual code drills and calm spoken English to ATS-verified `.docx`/`.pdf` resumes and Job Tracker analytics — everything works together in one workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PLATFORM_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                interactive
                onClick={() => navigate(user ? item.to : "/login")}
                className="p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-8 h-8 rounded-md bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                      <Icon size={16} className={item.iconClass} />
                    </div>
                    <Badge variant="neutral" size="sm">
                      {item.badge}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-100 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    {item.desc}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-indigo-400">
                  <span>{user ? "Open module" : "Sign in to explore"}</span>
                  <ArrowRight size={12} />
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. Curriculum Matrix Section */}
      <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 w-full">
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="accent" size="sm">MERN + AI Fallbacks</Badge>
                <span className="text-xs font-mono text-zinc-400">Full Curriculum Breakdown</span>
              </div>
              <h3 className="text-lg font-bold text-zinc-100 tracking-tight">
                MERN Production Architecture Syllabus
              </h3>
            </div>

            <Button
              variant="indigo"
              size="sm"
              icon={ArrowRight}
              onClick={() => navigate(user ? "/interview" : "/register")}
            >
              Start Free Practice
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300 font-semibold">JavaScript Runtime</span>
                <Badge variant="neutral" size="sm">60 Qs</Badge>
              </div>
              <p className="text-[11px] text-zinc-500 font-sans">
                Closures, Prototype chain, Event Loop, Promises, Garbage Collection.
              </p>
            </div>

            <div className="p-3.5 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300 font-semibold">React &amp; Architecture</span>
                <Badge variant="neutral" size="sm">55 Qs</Badge>
              </div>
              <p className="text-[11px] text-zinc-500 font-sans">
                Fiber reconciler, Hooks internals, Server Actions, Zustand, Performance.
              </p>
            </div>

            <div className="p-3.5 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300 font-semibold">Node.js &amp; Backend</span>
                <Badge variant="neutral" size="sm">50 Qs</Badge>
              </div>
              <p className="text-[11px] text-zinc-500 font-sans">
                Streams, Clustering, JWT auth, Middleware pipelines, Rate limiting.
              </p>
            </div>

            <div className="p-3.5 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300 font-semibold">MongoDB &amp; Indexing</span>
                <Badge variant="neutral" size="sm">45 Qs</Badge>
              </div>
              <p className="text-[11px] text-zinc-500 font-sans">
                Aggregation framework, Index optimization, Transactions, Sharding.
              </p>
            </div>

            <div className="p-3.5 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300 font-semibold">Production Scenarios</span>
                <Badge variant="neutral" size="sm">40 Qs</Badge>
              </div>
              <p className="text-[11px] text-zinc-500 font-sans">
                Real incident handling, API debugging, bug hunts, deployment reviews.
              </p>
            </div>

            <div className="p-3.5 rounded-md bg-white/[0.02] border border-white/[0.06] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-300 font-semibold">System Design Basics</span>
                <Badge variant="neutral" size="sm">25 Qs</Badge>
              </div>
              <p className="text-[11px] text-zinc-500 font-sans">
                Caching (Redis), Load balancing, CDN, DB replication basics.
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* 4. Luxury Footer */}
      <footer className="border-t border-white/[0.06] py-8 text-center text-xs text-zinc-500 font-mono">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <img src="/logo.png" alt="Logo" className="w-5 h-5 object-contain" />
            <span className="text-zinc-400 font-semibold">StudyFlow Workspace</span>
            <span>•</span>
            <span>MERN Career &amp; Study OS</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-zinc-400">
            <Link to="/coding-lab" className="hover:text-white transition-colors">Coding Lab</Link>
            <Link to="/resume-builder" className="hover:text-white transition-colors">ATS Resume</Link>
            <Link to="/apply-kit?tab=tracker" className="hover:text-white transition-colors">Job Tracker</Link>
            <Link to="/interview" className="hover:text-white transition-colors">Interview Hub</Link>
            <Link to="/profile" className="hover:text-white transition-colors">Profile &amp; Prizes</Link>
            <Link to="/help" className="hover:text-white transition-colors">Help Guide</Link>
          </div>

          <div>© 2026 StudyFlow • Built for Manoj Chougule</div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
