import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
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
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Flame,
  Terminal,
  Code2,
  ClipboardList,
  Trophy,
  HelpCircle
} from "lucide-react";
import { Kbd } from "../ui";

const SIDEBAR_GROUPS = [
  {
    title: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, iconClass: "text-zinc-300" },
      { to: "/profile", label: "Profile & Prizes", icon: Trophy, iconClass: "text-amber-400" },
      { to: "/help", label: "Help & Guide", icon: HelpCircle, iconClass: "text-cyan-400" }
    ]
  },
  {
    title: "Interview Prep",
    items: [
      { to: "/interview/sprint", label: "Due-Only Sprint", icon: Zap, iconClass: "text-amber-400" },
      { to: "/interview", label: "Tech Q&A Hub", icon: Mic, iconClass: "text-indigo-400", exact: true },
      { to: "/self-intro", label: "Self-Intro Studio", icon: FileText, iconClass: "text-emerald-400" },
      { to: "/english-polisher", label: "English Coach", icon: Sparkles, iconClass: "text-cyan-400" },
      { to: "/calm-interview", label: "Calm Coach", icon: Shield, iconClass: "text-rose-400" },
      { to: "/war-room", label: "War-Room", icon: Flame, iconClass: "text-orange-400" },
      { to: "/resume-builder", label: "ATS Resume", icon: FileText, iconClass: "text-amber-300" }
    ]
  },
  {
    title: "Coding Lab",
    items: [
      { to: "/coding-lab", label: "Daily 15m Arena", icon: Terminal, iconClass: "text-emerald-400", matchPrefix: "/coding-lab", excludeSearch: "tab=vibe" },
      { to: "/coding-lab?tab=vibe", label: "Vibe-to-Practice", icon: Code2, iconClass: "text-indigo-400" }
    ]
  },
  {
    title: "Study",
    items: [
      { to: "/library", label: "Library", icon: BookOpen, iconClass: "text-emerald-400" },
      { to: "/challenge", label: "Roadmap", icon: CalendarCheck, iconClass: "text-amber-400", matchPrefix: "/challenge" },
      { to: "/revision", label: "Revision", icon: RotateCcw, iconClass: "text-sky-400" }
    ]
  },
  {
    title: "Career",
    items: [
      { to: "/apply-kit?tab=tracker", label: "Job Tracker", icon: ClipboardList, iconClass: "text-emerald-400" },
      { to: "/apply-kit", label: "Apply Kit", icon: Briefcase, iconClass: "text-sky-400", excludeSearch: "tab=tracker" }
    ]
  }
];

export const Sidebar = ({ onOpenCommandPalette }) => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("studyflow_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("studyflow_sidebar_collapsed", String(next));
    } catch {
      // ignore storage errors
    }
  };

  const isItemActive = (item) => {
    if (item.to.includes("?")) {
      return `${location.pathname}${location.search}` === item.to;
    }
    if (item.excludeSearch && location.search.includes(item.excludeSearch)) {
      return false;
    }
    if (item.exact) return location.pathname === item.to;
    if (location.pathname === item.to) return true;
    if (item.matchPrefix && location.pathname.startsWith(item.matchPrefix)) return true;
    return false;
  };

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 sticky top-[53px] h-[calc(100dvh-53px)] bg-[#0B0D12] border-r border-white/[0.08] transition-all duration-200 select-none ${
        collapsed ? "w-[64px]" : "w-56"
      }`}
    >
      {/* Quick Search Trigger */}
      <div className="p-2.5 border-b border-white/[0.06]">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Quick Jump (/ or Ctrl+K)"
          className={`w-full h-8 rounded-md bg-[#08090C] border border-white/[0.08] hover:border-white/[0.16] text-xs text-zinc-400 hover:text-zinc-200 transition-colors flex items-center cursor-pointer ${
            collapsed ? "justify-center px-0" : "justify-between px-2.5"
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search size={13} className="shrink-0" />
            {!collapsed && <span className="truncate font-mono text-[11px]">Quick Jump...</span>}
          </span>
          {!collapsed && <Kbd>/</Kbd>}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-4">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    className={`flex items-center gap-2.5 rounded-md transition-colors text-xs ${
                      collapsed ? "justify-center py-2 px-0" : "px-2.5 py-1.5"
                    } ${
                      active
                        ? "bg-[#1C202C] text-zinc-100 font-semibold border border-white/[0.12] shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
                    }`}
                  >
                    <Icon size={14} className={`shrink-0 ${item.iconClass}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Collapse Toggle Footer */}
      <div className="p-2 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={toggleCollapse}
          className={`w-full h-8 rounded-md text-xs text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04] flex items-center transition-colors cursor-pointer ${
            collapsed ? "justify-center" : "gap-2 px-2.5"
          }`}
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
          {!collapsed && <span className="font-mono text-[11px]">Collapse</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
