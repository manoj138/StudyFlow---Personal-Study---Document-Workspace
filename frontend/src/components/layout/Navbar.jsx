import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LogOut,
  Search,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Mic,
  BookOpen,
  LayoutDashboard,
  RotateCcw,
  CalendarCheck,
  FileText,
  Sparkles,
  Shield,
  Briefcase,
  Zap,
  Terminal,
  Code2,
  ClipboardList,
  Trophy,
  HelpCircle
} from "lucide-react";
import { Button, Badge, Kbd } from "../ui";

const STUDY_MENU_ITEMS = [
  {
    to: "/coding-lab",
    label: "Daily 15m Arena",
    desc: "No-AI manual MERN coding drills",
    icon: Terminal,
    iconClass: "text-emerald-400",
    matchPrefix: "/coding-lab",
    excludeSearch: "tab=vibe"
  },
  {
    to: "/coding-lab?tab=vibe",
    label: "Vibe-to-Practice",
    desc: "Turn AI snippets into manual drills",
    icon: Code2,
    iconClass: "text-indigo-400"
  },
  {
    to: "/library",
    label: "Library",
    desc: "PDFs, notes & annotations",
    icon: BookOpen,
    iconClass: "text-emerald-400",
    matchPrefix: "/document"
  },
  {
    to: "/challenge",
    label: "Roadmap",
    desc: "Daily study challenges & plans",
    icon: CalendarCheck,
    iconClass: "text-amber-400",
    matchPrefix: "/challenge"
  },
  {
    to: "/revision",
    label: "Revision",
    desc: "Spaced flashcards & quick review",
    icon: RotateCcw,
    iconClass: "text-sky-400"
  }
];

const INTERVIEW_MENU_ITEMS = [
  {
    to: "/interview/sprint",
    label: "Due-Only Sprint",
    desc: "Cross-set due recall queue",
    icon: Zap,
    iconClass: "text-amber-400"
  },
  {
    to: "/interview",
    label: "Interview Hub",
    desc: "Technical Q&A & mock rounds",
    icon: Mic,
    iconClass: "text-indigo-400",
    matchPrefix: "/interview"
  },
  {
    to: "/self-intro",
    label: "Self-Intro Studio",
    desc: "Resume intro & project scripts",
    icon: FileText,
    iconClass: "text-emerald-400"
  },
  {
    to: "/english-polisher",
    label: "English Coach",
    desc: "Fluency polisher & 50 topics",
    icon: Sparkles,
    iconClass: "text-cyan-400"
  },
  {
    to: "/calm-interview",
    label: "Calm Coach",
    desc: "Anti-panic & rescue phrases",
    icon: Shield,
    iconClass: "text-rose-400"
  },
  {
    to: "/resume-builder",
    label: "ATS Resume Builder",
    desc: "1-page role clones & PDF export",
    icon: FileText,
    iconClass: "text-amber-400"
  }
];

export const Navbar = ({ onOpenCommandPalette }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // null | "study" | "interview"
  const navRef = useRef(null);

  // Close dropdowns on route change
  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;

  const isItemActive = (item) => {
    if (item.to.includes("?")) {
      return `${location.pathname}${location.search}` === item.to;
    }
    if (item.excludeSearch && location.search.includes(item.excludeSearch)) {
      return false;
    }
    return isActive(item.to) || (item.matchPrefix && location.pathname.startsWith(item.matchPrefix));
  };

  const isGroupActive = (items) => items.some(isItemActive);

  const renderDropdownGroup = (groupKey, label, GroupIcon, groupIconClass, items) => {
    const isOpen = openMenu === groupKey;
    const active = isGroupActive(items);

    return (
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpenMenu(isOpen ? null : groupKey)}
          aria-expanded={isOpen}
          className={`px-3 py-1.5 rounded-[5px] transition-colors flex items-center gap-1.5 select-none whitespace-nowrap cursor-pointer ${
            active || isOpen
              ? "bg-[#1C202C] text-zinc-100 shadow-sm border border-white/[0.12] font-semibold"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
          }`}
        >
          <GroupIcon size={13} className={groupIconClass} />
          <span>{label}</span>
          <ChevronDown
            size={12}
            className={`text-zinc-400 transition-transform duration-150 ${isOpen ? "rotate-180 text-zinc-200" : ""}`}
          />
        </button>

        {isOpen && (
          <div className="absolute left-0 top-full mt-2 w-64 rounded-lg bg-[#12151C] border border-white/[0.12] shadow-2xl p-1.5 z-50 space-y-0.5">
            {items.map((item) => {
              const Icon = item.icon;
              const itemActive = isItemActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpenMenu(null)}
                  className={`flex items-start gap-2.5 p-2 rounded-md transition-colors ${
                    itemActive
                      ? "bg-[#1C202C] text-white border border-white/[0.1]"
                      : "text-zinc-300 hover:bg-white/[0.05] hover:text-white border border-transparent"
                  }`}
                >
                  <div className="mt-0.5 p-1.5 rounded bg-[#08090C] border border-white/[0.08] shrink-0">
                    <Icon size={13} className={item.iconClass} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium leading-tight">{item.label}</div>
                    <div className="text-[11px] text-zinc-500 leading-tight mt-0.5 truncate">
                      {item.desc}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[#0E1015]/90 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2 md:gap-3 lg:gap-4 text-zinc-100 font-sans shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      {/* Brand Logo & Tag */}
      <Link
        to={user ? "/dashboard" : "/"}
        onClick={() => setMobileMenuOpen(false)}
        className="flex items-center gap-2.5 group shrink-0"
      >
        <img
          src="/logo.png"
          alt="StudyFlow Logo"
          className="w-7 h-7 object-contain"
        />
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-sm sm:text-base tracking-tight text-zinc-100 whitespace-nowrap">
            Study<span className="text-zinc-400">Flow</span>
          </span>
          <span className="hidden xl:inline-flex">
            <Badge variant="neutral" size="sm">Workspace</Badge>
          </span>
        </div>
      </Link>

      {/* Tablet (md..lg) Navigation — hidden on lg+ because Sidebar takes over */}
      {user && (
        <nav
          ref={navRef}
          className="hidden md:flex lg:hidden items-center gap-1.5 bg-[#08090C] p-1 rounded-md border border-white/[0.08] text-xs font-medium"
        >
          <Link
            to="/dashboard"
            className={`px-3 py-1.5 rounded-[5px] transition-colors flex items-center gap-1.5 select-none whitespace-nowrap shrink-0 ${
              isActive("/dashboard")
                ? "bg-[#1C202C] text-zinc-100 shadow-sm border border-white/[0.12] font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
            }`}
          >
            <LayoutDashboard size={13} />
            <span>Dashboard</span>
          </Link>

          {renderDropdownGroup("study", "Study", BookOpen, "text-amber-400", STUDY_MENU_ITEMS)}

          {renderDropdownGroup(
            "interview",
            "Interview Prep",
            Mic,
            "text-indigo-400",
            INTERVIEW_MENU_ITEMS
          )}

          <Link
            to="/apply-kit"
            className={`px-3 py-1.5 rounded-[5px] transition-colors flex items-center gap-1.5 select-none whitespace-nowrap shrink-0 ${
              isActive("/apply-kit")
                ? "bg-[#1C202C] text-zinc-100 shadow-sm border border-white/[0.12] font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
            }`}
          >
            <Briefcase size={13} className="text-sky-400" />
            <span>Apply Kit</span>
          </Link>
        </nav>
      )}

      {/* Desktop Right Controls */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        {user && (
          <Link
            to="/help"
            title="StudyFlow Help & User Manual"
            className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs transition-colors whitespace-nowrap ${
              location.pathname === "/help"
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-200"
                : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-cyan-300 hover:border-cyan-400/35"
            }`}
          >
            <HelpCircle size={13} className="text-cyan-400" />
            <span className="font-mono text-[11px]">Help</span>
          </Link>
        )}
        {user && (
          <button
            onClick={onOpenCommandPalette}
            className="flex items-center gap-2 h-8 px-2.5 rounded-md bg-[#08090C] border border-white/[0.08] text-xs text-zinc-400 hover:text-zinc-200 hover:border-white/[0.14] transition-colors cursor-pointer whitespace-nowrap"
            title="Quick Jump (/ or Ctrl+K)"
          >
            <Search size={13} />
            <span className="font-mono text-[11px]">Jump...</span>
            <Kbd>/</Kbd>
          </button>
        )}

        {user ? (
          <div className="flex items-center gap-2">
            <Link
              to="/profile"
              title="Open Profile & Bronze/Silver/Gold/Platinum Prizes"
              className={`flex items-center gap-2 text-xs font-mono border px-2 lg:px-2.5 py-1 rounded-md transition-colors ${
                location.pathname === "/profile"
                  ? "bg-indigo-600/20 border-indigo-500/45 text-white"
                  : "bg-[#08090C] border-white/[0.08] text-zinc-300 hover:border-amber-400/40 hover:text-white"
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 flex items-center justify-center text-[10px] font-bold shrink-0">
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="hidden lg:inline truncate max-w-[110px]">{user.name}</span>
              <Trophy size={11} className="text-amber-400 shrink-0" />
            </Link>

            <Button
              variant="ghost"
              size="sm"
              icon={LogOut}
              onClick={handleLogout}
              title="Logout"
              className="text-zinc-400 hover:text-rose-400"
            />
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-medium">
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">Get Started</Button>
            </Link>
          </div>
        )}
      </div>

      {/* Mobile Controls */}
      <div className="flex md:hidden items-center gap-1.5 shrink-0">
        {user && (
          <Button
            variant="ghost"
            size="sm"
            icon={Search}
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenCommandPalette?.();
            }}
            title="Quick Jump"
            aria-label="Quick Jump"
          />
        )}

        {user ? (
          <Button
            variant="secondary"
            size="sm"
            icon={mobileMenuOpen ? X : Menu}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          />
        ) : (
          <div className="flex items-center gap-1.5">
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/register" className="hidden xs:inline-flex">
              <Button variant="primary" size="sm">Start</Button>
            </Link>
          </div>
        )}
      </div>

      {/* Mobile Menu Backdrop & Overlay */}
      {mobileMenuOpen && user && (
        <>
          <div
            className="fixed inset-0 top-[53px] bg-black/60 backdrop-blur-[2px] z-40 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute top-full left-0 right-0 border-b border-white/[0.08] p-4 pb-6 space-y-3 md:hidden shadow-2xl bg-[#0E1015] z-50 h-[calc(100dvh-53px)] overflow-y-auto flex flex-col justify-between">
            <div className="space-y-3">
            <div className="flex items-center gap-2.5 p-3 rounded-md bg-[#08090C] border border-white/[0.08]">
              <div className="w-8 h-8 rounded-full bg-zinc-700 text-zinc-200 flex items-center justify-center font-bold text-xs shrink-0">
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-semibold text-zinc-100 truncate">{user.name}</h4>
                <p className="text-[11px] font-mono text-zinc-400 truncate">{user.email}</p>
              </div>
            </div>

          <div className="space-y-1">
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between transition-colors ${
                isActive("/dashboard")
                  ? "bg-[#1C202C] text-zinc-100 font-semibold border border-white/[0.12]"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex items-center gap-2">
                <LayoutDashboard size={13} />
                <span>Dashboard</span>
              </div>
              <ChevronRight size={13} className="text-zinc-500" />
            </Link>

            <div className="pt-2 pb-1 px-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Study & Revision
            </div>
            {STUDY_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between transition-colors ${
                    isItemActive(item)
                      ? "bg-[#1C202C] text-zinc-100 font-semibold border border-white/[0.12]"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon size={13} className={item.iconClass} />
                    <span>{item.label}</span>
                  </div>
                  <ChevronRight size={13} className="text-zinc-500" />
                </Link>
              );
            })}

            <div className="pt-2 pb-1 px-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Interview & Career
            </div>
            {INTERVIEW_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between transition-colors ${
                    isItemActive(item)
                      ? "bg-[#1C202C] text-zinc-100 font-semibold border border-white/[0.12]"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon size={13} className={item.iconClass} />
                    <span>{item.label}</span>
                  </div>
                  <ChevronRight size={13} className="text-zinc-500" />
                </Link>
              );
            })}

            <Link
              to="/apply-kit?tab=tracker"
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between transition-colors ${
                `${location.pathname}${location.search}` === "/apply-kit?tab=tracker"
                  ? "bg-[#1C202C] text-zinc-100 font-semibold border border-white/[0.12]"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex items-center gap-2">
                <ClipboardList size={13} className="text-emerald-400" />
                <span>Job Tracker (Log Applied Jobs)</span>
              </div>
              <ChevronRight size={13} className="text-zinc-500" />
            </Link>

            <Link
              to="/apply-kit"
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between transition-colors ${
                isActive("/apply-kit")
                  ? "bg-[#1C202C] text-zinc-100 font-semibold border border-white/[0.12]"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Briefcase size={13} className="text-sky-400" />
                <span>Job Apply Kit & HR Calls</span>
              </div>
              <ChevronRight size={13} className="text-zinc-500" />
            </Link>
          </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] shrink-0 space-y-2">
            <Link
              to="/help"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between bg-[#08090C] border border-white/[0.08] text-zinc-200 hover:border-cyan-400/40"
            >
              <div className="flex items-center gap-2">
                <HelpCircle size={13} className="text-cyan-400" />
                <span>Help &amp; User Guide (मराठी / EN)</span>
              </div>
              <ChevronRight size={13} className="text-zinc-500" />
            </Link>
            <Link
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between bg-[#08090C] border border-white/[0.08] text-zinc-200 hover:border-amber-400/40"
            >
              <div className="flex items-center gap-2">
                <Trophy size={13} className="text-amber-400" />
                <span>Profile &amp; Prizes ({user?.name || "Account"})</span>
              </div>
              <ChevronRight size={13} className="text-zinc-500" />
            </Link>
            <Button
              variant="danger"
              size="sm"
              icon={LogOut}
              className="w-full min-h-[42px]"
              onClick={handleLogout}
            >
              Logout Account
            </Button>
          </div>
        </div>
        </>
      )}
    </header>
  );
};

export default Navbar;
