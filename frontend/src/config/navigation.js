import {
  LayoutDashboard,
  Trophy,
  Terminal,
  Mic,
  FileText,
  Sparkles,
  Shield,
  Flame,
  Briefcase,
  BookOpen,
  CalendarCheck,
  RotateCcw
} from "lucide-react";

export const NAV_GROUPS = [
  {
    id: "workspace",
    title: "Workspace",
    icon: LayoutDashboard,
    iconClass: "text-zinc-300",
    items: [
      {
        to: "/dashboard",
        label: "Dashboard",
        desc: "Daily control room & quick progress",
        icon: LayoutDashboard,
        iconClass: "text-zinc-300"
      },
      {
        to: "/profile",
        label: "Profile & Prizes",
        desc: "Bronze, Silver, Gold & Platinum trophies",
        icon: Trophy,
        iconClass: "text-amber-400"
      }
    ]
  },
  {
    id: "code",
    title: "Coding",
    icon: Terminal,
    iconClass: "text-emerald-400",
    items: [
      {
        to: "/coding-lab",
        label: "Coding Lab",
        desc: "15m Arena, .md tasks & Vibe-to-Practice",
        icon: Terminal,
        iconClass: "text-emerald-400",
        matchPrefix: "/coding-lab"
      }
    ]
  },
  {
    id: "interview",
    title: "Interview & Speaking",
    icon: Mic,
    iconClass: "text-indigo-400",
    items: [
      {
        to: "/interview",
        label: "Tech Q&A & Sprint",
        desc: "250+ questions, Due Sprint & mock rounds",
        icon: Mic,
        iconClass: "text-indigo-400",
        matchPrefix: "/interview"
      },
      {
        to: "/self-intro",
        label: "Self-Intro",
        desc: "Resume 30s/60s pitch & project Q&A",
        icon: Sparkles,
        iconClass: "text-emerald-400"
      },
      {
        to: "/english-polisher",
        label: "English Coach",
        desc: "Spoken fluency & 50 daily topics",
        icon: Sparkles,
        iconClass: "text-cyan-400"
      },
      {
        to: "/calm-interview",
        label: "Calm Coach",
        desc: "5s anti-freeze & rescue phrases",
        icon: Shield,
        iconClass: "text-rose-400"
      },
      {
        to: "/war-room",
        label: "War-Room",
        desc: "15-min pre-call briefing & JD traps",
        icon: Flame,
        iconClass: "text-orange-400"
      }
    ]
  },
  {
    id: "career",
    title: "Career",
    icon: Briefcase,
    iconClass: "text-sky-400",
    items: [
      {
        to: "/resume-builder",
        label: "ATS Resume",
        desc: "1-page clones, Audit, Portal Sync & .docx",
        icon: FileText,
        iconClass: "text-amber-300"
      },
      {
        to: "/apply-kit",
        label: "Jobs & Apply Kit",
        desc: "Job Tracker, Apply Vault & HR call scripts",
        icon: Briefcase,
        iconClass: "text-sky-400",
        matchPrefix: "/apply-kit"
      }
    ]
  },
  {
    id: "study",
    title: "Study",
    icon: BookOpen,
    iconClass: "text-sky-400",
    items: [
      {
        to: "/library",
        label: "Library",
        desc: "PDFs, notes, highlights & videos",
        icon: BookOpen,
        iconClass: "text-emerald-400",
        matchPrefix: "/document"
      },
      {
        to: "/challenge",
        label: "Roadmap",
        desc: "Daily study challenges & streaks",
        icon: CalendarCheck,
        iconClass: "text-amber-400",
        matchPrefix: "/challenge"
      },
      {
        to: "/revision",
        label: "Revision",
        desc: "Spaced flashcards & study notes",
        icon: RotateCcw,
        iconClass: "text-sky-400"
      }
    ]
  }
];

export const isNavItemActive = (item, location) => {
  if (!item?.to) return false;
  if (item.to.includes("?")) {
    return `${location.pathname}${location.search}` === item.to;
  }
  if (item.excludeSearch && location.search.includes(item.excludeSearch)) {
    return false;
  }
  if (location.pathname === item.to) return true;
  if (item.matchPrefix && location.pathname.startsWith(item.matchPrefix)) return true;
  return false;
};
