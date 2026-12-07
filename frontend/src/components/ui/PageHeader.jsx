import React from "react";
import { Badge } from "./Badge";

/**
 * PageHeader - Developer Cockpit Command Strip
 * Replaces mismatched hero banners with a consistent, sharp header.
 */
export const PageHeader = ({
  breadcrumb,
  title,
  description,
  badge,
  actions,
  className = ""
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-zinc-800/80 ${className}`}
    >
      <div className="space-y-1 min-w-0">
        {(breadcrumb || badge) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
            {breadcrumb && <span>{breadcrumb}</span>}
            {badge && (
              <Badge variant="accent" size="sm">
                {badge}
              </Badge>
            )}
          </div>
        )}
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-100 leading-snug break-words">
          {title}
        </h1>
        {description && (
          <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap w-full sm:w-auto">
          {actions}
        </div>
      )}
    </div>
  );
};

export default PageHeader;
