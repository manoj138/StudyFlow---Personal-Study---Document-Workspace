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
  LayoutDashboard,
  Terminal,
  Trophy,
  HelpCircle
} from "lucide-react";
import { Button, Badge, Kbd } from "../ui";
import { NAV_GROUPS, isNavItemActive } from "../../config/navigation";

export const Navbar = ({ onOpenCommandPalette }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const navRef = useRef(null);

  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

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

  const tabletDropdownGroups = NAV_GROUPS.filter((g) =>
    ["interview", "career", "study"].includes(g.id)
  );

  const renderDropdownGroup = (group) => {
    const isOpen = openMenu === group.id;
    const active = group.items.some((item) => isNavItemActive(item, location));
    const GroupIcon = group.icon;

    return (
      <div key={group.id} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpenMenu(isOpen ? null : group.id)}
          aria-expanded={isOpen}
          className={`px-3 py-1.5 rounded-[5px] transition-colors flex items-center gap-1.5 select-none whitespace-nowrap cursor-pointer ${
            active || isOpen
              ? "bg-[#1C202C] text-zinc-100 shadow-sm border border-white/[0.12] font-semibold"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
          }`}
        >
          <GroupIcon size={13} className={group.iconClass} />
          <span>{group.title}</span>
          <ChevronDown
            size={12}
            className={`text-zinc-400 transition-transform duration-150 ${isOpen ? "rotate-180 text-zinc-200" : ""}`}
          />
        </button>

        {isOpen && (
          <div className="absolute left-0 top-full mt-2 w-64 rounded-lg bg-[#12151C] border border-white/[0.12] shadow-2xl p-1.5 z-50 space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const itemActive = isNavItemActive(item, location);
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

      {/* Tablet (md..lg) Navigation — mirrors NAV_GROUPS 1:1, hidden on lg+ because Sidebar takes over */}
      {user && (
        <nav
          ref={navRef}
          className="hidden md:flex lg:hidden items-center gap-1 bg-[#08090C] p-1 rounded-md border border-white/[0.08] text-xs font-medium"
        >
          <Link
            to="/dashboard"
            className={`px-2.5 py-1.5 rounded-[5px] transition-colors flex items-center gap-1.5 select-none whitespace-nowrap shrink-0 ${
              location.pathname === "/dashboard"
                ? "bg-[#1C202C] text-zinc-100 shadow-sm border border-white/[0.12] font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
            }`}
          >
            <LayoutDashboard size={13} />
            <span>Dashboard</span>
          </Link>

          <Link
            to="/coding-lab"
            className={`px-2.5 py-1.5 rounded-[5px] transition-colors flex items-center gap-1.5 select-none whitespace-nowrap shrink-0 ${
              location.pathname.startsWith("/coding-lab")
                ? "bg-[#1C202C] text-zinc-100 shadow-sm border border-white/[0.12] font-semibold"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
            }`}
          >
            <Terminal size={13} className="text-emerald-400" />
            <span>Coding Lab</span>
          </Link>

          {tabletDropdownGroups.map(renderDropdownGroup)}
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
            className="flex lg:hidden items-center gap-2 h-8 px-2.5 rounded-md bg-[#08090C] border border-white/[0.08] text-xs text-zinc-400 hover:text-zinc-200 hover:border-white/[0.14] transition-colors cursor-pointer whitespace-nowrap"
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
              title="Open Profile & Trophies"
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

      {/* Mobile Controls (<md) */}
      <div className="flex md:hidden items-center gap-1.5">
        {user && (
          <Button
            variant="secondary"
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

      {/* Mobile Menu Overlay — uses exact same NAV_GROUPS */}
      {mobileMenuOpen && user && (
        <>
          <div
            className="fixed inset-0 top-[53px] bg-black/60 backdrop-blur-[2px] z-40 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute top-full left-0 right-0 border-b border-white/[0.08] p-4 pb-6 space-y-3 md:hidden shadow-2xl bg-[#0E1015] z-50 h-[calc(100dvh-53px)] overflow-y-auto flex flex-col justify-between">
            <div className="space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1">
                  <div className="px-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(item, location);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between transition-colors ${
                          active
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
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-white/[0.08] shrink-0 space-y-2">
              <Link
                to="/help"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full p-2.5 rounded-md text-xs font-medium flex items-center justify-between bg-[#08090C] border border-white/[0.08] text-zinc-200 hover:border-cyan-400/40"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle size={13} className="text-cyan-400" />
                  <span>Help &amp; User Guide</span>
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
