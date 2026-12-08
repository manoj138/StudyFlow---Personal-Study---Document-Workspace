import React from "react";

/**
 * ReadinessRing - Circular SVG Quantitative Score Indicator
 */
export const ReadinessRing = ({
  score = 0,
  size = 64,
  strokeWidth = 6,
  label,
  className = ""
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75
      ? "#10B981"
      : clamped >= 50
      ? "#F59E0B"
      : "#F43F5E";

  const textColor =
    clamped >= 75
      ? "text-emerald-400"
      : clamped >= 50
      ? "text-amber-400"
      : "text-rose-400";

  return (
    <div className={`inline-flex flex-col items-center gap-1 shrink-0 ${className}`}>
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <span
          className={`absolute font-mono font-bold tabular-nums ${textColor}`}
          style={{ fontSize: size >= 72 ? "0.95rem" : size >= 52 ? "0.75rem" : "0.65rem" }}
        >
          {clamped}%
        </span>
      </div>
      {label && (
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {label}
        </span>
      )}
    </div>
  );
};

export default ReadinessRing;
