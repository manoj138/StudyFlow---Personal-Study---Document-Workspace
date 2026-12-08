import React from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Sparkles, Shield, Mic, CheckCircle2 } from "lucide-react";

const JOURNEY_STEPS = [
  {
    id: "resume",
    step: "1",
    label: "ATS Resume",
    sub: "Role Cloner",
    to: "/resume-builder",
    icon: FileText,
    color: "text-amber-400"
  },
  {
    id: "intro",
    step: "2",
    label: "Self-Intro",
    sub: "30s/60s Pitch",
    to: "/self-intro",
    icon: Sparkles,
    color: "text-emerald-400"
  },
  {
    id: "english",
    step: "3",
    label: "English Coach",
    sub: "Fluency & Diff",
    to: "/english-polisher",
    icon: CheckCircle2,
    color: "text-cyan-400"
  },
  {
    id: "calm",
    step: "4",
    label: "Calm Coach",
    sub: "5s Anti-Freeze",
    to: "/calm-interview",
    icon: Shield,
    color: "text-rose-400"
  },
  {
    id: "interview",
    step: "5",
    label: "Tech Q&A Hub",
    sub: "250+ Questions",
    to: "/interview",
    icon: Mic,
    color: "text-indigo-400"
  }
];

export const InterviewJourneyBar = ({ activeStep = "interview", className = "" }) => {
  const navigate = useNavigate();

  return (
    <div
      className={`rounded-lg bg-[#0E1015] border border-white/[0.08] p-2 sm:p-2.5 overflow-x-auto no-scrollbar ${className}`}
    >
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-max sm:min-w-0 sm:grid sm:grid-cols-5">
        {JOURNEY_STEPS.map((item) => {
          const Icon = item.icon;
          const isCurrent = activeStep === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.to)}
              className={`px-2.5 py-1.5 rounded-md border text-left transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                isCurrent
                  ? "bg-[#1C202C] border-indigo-500/50 text-white shadow-sm"
                  : "bg-[#08090C] border-white/[0.06] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.14]"
              }`}
            >
              <div className="w-6 h-6 rounded bg-[#0E1015] border border-white/[0.08] flex items-center justify-center shrink-0">
                <Icon size={13} className={item.color} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold leading-tight flex items-center gap-1 whitespace-nowrap">
                  <span className="font-mono text-[10px] text-zinc-500">{item.step}.</span>
                  <span>{item.label}</span>
                </div>
                <div className="text-[10px] text-zinc-500 font-mono truncate hidden md:block">
                  {item.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default InterviewJourneyBar;
