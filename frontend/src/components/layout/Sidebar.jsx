import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  HelpCircle
} from "lucide-react";
import { Kbd } from "../ui";
import { NAV_GROUPS, isNavItemActive } from "../../config/navigation";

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

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 sticky top-[53px] h-[calc(100dvh-53px)] bg-[#0B0D12] border-r border-white/[0.08] transition-all duration-200 select-none no-print print:hidden ${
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

      {/* Unified Navigation Groups */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item, location);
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

      {/* Footer Utilities: Help & Collapse */}
      <div className="p-2 border-t border-white/[0.06] space-y-1">
        <Link
          to="/help"
          title={collapsed ? "Help & Guide" : undefined}
          className={`w-full h-8 rounded-md text-xs flex items-center transition-colors ${
            collapsed ? "justify-center px-0" : "gap-2 px-2.5"
          } ${
            location.pathname === "/help"
              ? "bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 font-semibold"
              : "text-zinc-400 hover:text-cyan-300 hover:bg-white/[0.04]"
          }`}
        >
          <HelpCircle size={14} className="text-cyan-400 shrink-0" />
          {!collapsed && <span className="truncate">Help &amp; Guide</span>}
        </Link>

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
