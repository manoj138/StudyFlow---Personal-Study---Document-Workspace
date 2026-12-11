import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  Search,
  LayoutDashboard,
  BookOpen,
  CalendarCheck,
  RotateCcw,
  Mic,
  FileText,
  Sparkles,
  Shield,
  Briefcase,
  Zap,
  ArrowRight,
  X,
  Flame,
  Terminal,
  Code2,
  ClipboardList,
  Trophy,
  HelpCircle
} from "lucide-react";
import API from "../../services/api";
import { getInterviewSets } from "../../services/interviewService";
import { Kbd } from "../ui";

const QUICK_ROUTES = [
  { label: "Dashboard Cockpit", sub: "Daily control room & quick progress", to: "/dashboard", icon: LayoutDashboard, group: "Workspace" },
  { label: "Profile & Prizes", sub: "Bronze, Silver, Gold & Platinum trophies", to: "/profile", icon: Trophy, group: "Workspace" },
  { label: "Help & User Guide", sub: "Marathi + English manual for every feature", to: "/help", icon: HelpCircle, group: "Workspace" },
  { label: "Coding Lab — Daily 15m Arena", sub: "No-AI manual MERN coding & .md tasks", to: "/coding-lab", icon: Terminal, group: "Coding" },
  { label: "Vibe-to-Practice Converter", sub: "Convert AI code snippets into manual drills", to: "/coding-lab?tab=vibe", icon: Code2, group: "Coding" },
  { label: "Today's Due-Only Sprint", sub: "Cross-set active recall due queue", to: "/interview/sprint", icon: Zap, group: "Interview & Speaking" },
  { label: "Tech Q&A Hub", sub: "250+ MERN questions & mock rounds", to: "/interview", icon: Mic, group: "Interview & Speaking" },
  { label: "Self-Intro Studio", sub: "Resume scripts, teleprompter & project pitches", to: "/self-intro", icon: Sparkles, group: "Interview & Speaking" },
  { label: "English Fluency Coach", sub: "Daily 50 topics & sentence polisher", to: "/english-polisher", icon: Sparkles, group: "Interview & Speaking" },
  { label: "Calm Interview Coach", sub: "5s anti-freeze & 3-Q pressure sim", to: "/calm-interview", icon: Shield, group: "Interview & Speaking" },
  { label: "Emergency War-Room", sub: "15-min pre-call sheet & JD traps", to: "/war-room", icon: Flame, group: "Interview & Speaking" },
  { label: "ATS Resume Studio", sub: "1-page clones, Audit, Portal Sync & .docx", to: "/resume-builder", icon: FileText, group: "Career" },
  { label: "Job Application Tracker", sub: "Log applied jobs, platforms & raw JDs", to: "/apply-kit?tab=tracker", icon: ClipboardList, group: "Career" },
  { label: "Apply Kit Vault & HR Calls", sub: "1-click links, emails & call scripts", to: "/apply-kit?tab=vault", icon: Briefcase, group: "Career" },
  { label: "Document Library", sub: "PDFs, notes & YouTube study docs", to: "/library", icon: BookOpen, group: "Study" },
  { label: "Study Roadmaps", sub: "Daily challenges & streak tracking", to: "/challenge", icon: CalendarCheck, group: "Study" },
  { label: "Revision Center", sub: "Spaced repetition queue", to: "/revision", icon: RotateCcw, group: "Study" }
];

export const CommandPalette = ({ isOpen, onClose, isAuthenticated }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [sets, setSets] = useState([]);
  const [docs, setDocs] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setSelectedIdx(0);
    setTimeout(() => inputRef.current?.focus(), 30);

    if (isAuthenticated) {
      Promise.allSettled([getInterviewSets(), API.get("/documents")]).then(([setsRes, docsRes]) => {
        if (setsRes.status === "fulfilled" && setsRes.value?.success) {
          setSets(setsRes.value.interviewSets || []);
        }
        if (docsRes.status === "fulfilled" && docsRes.value?.data?.success) {
          setDocs(docsRes.value.data.data || []);
        }
      });
    }
  }, [isOpen, isAuthenticated]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const items = [
    ...QUICK_ROUTES.map((r) => ({ ...r, kind: r.group })),
    ...sets.map((s) => ({
      label: s.title,
      sub: `${s.topic || "General"} • ${s.questionCount || 0} questions`,
      to: `/interview/${s._id}`,
      icon: Mic,
      kind: "Interview Sets"
    })),
    ...docs.slice(0, 20).map((d) => ({
      label: d.title,
      sub: d.fileName || "Study Document",
      to: `/document/${d._id}`,
      icon: BookOpen,
      kind: "Library Docs"
    }))
  ].filter((item) => {
    if (!q) return true;
    return (
      item.label?.toLowerCase().includes(q) ||
      item.sub?.toLowerCase().includes(q) ||
      item.kind?.toLowerCase().includes(q)
    );
  }).slice(0, 14);

  const handleSelect = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter" && items[selectedIdx]) {
      e.preventDefault();
      handleSelect(items[selectedIdx]);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-start justify-center pt-[12vh] px-4 bg-black/75 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div
        onKeyDown={handleKeyDown}
        className="relative z-10 w-full max-w-xl rounded-xl bg-[#12151C] border border-white/[0.14] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.08] bg-[#0E1015]">
          <Search size={15} className="text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            placeholder="Jump to page, interview set, or library document..."
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-200 p-1 rounded cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs font-mono text-zinc-500">
              No matching pages, interview sets, or documents found.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={`${item.to}-${idx}`}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1C202C] text-white border border-indigo-500/40"
                      : "text-zinc-300 hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded bg-[#08090C] border border-white/[0.08] shrink-0">
                      <Icon size={13} className="text-indigo-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      <div className="text-[11px] text-zinc-500 truncate">{item.sub}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-400">
                      {item.kind}
                    </span>
                    <ArrowRight size={12} className="text-zinc-500" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-white/[0.06] bg-[#0E1015] flex items-center justify-between text-[11px] font-mono text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><Kbd>↑↓</Kbd> Navigate</span>
            <span className="flex items-center gap-1"><Kbd>Enter</Kbd> Open</span>
          </div>
          <span className="flex items-center gap-1"><Kbd>Esc</Kbd> Close</span>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CommandPalette;
