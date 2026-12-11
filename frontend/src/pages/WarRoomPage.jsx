import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Flame,
  Plus,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Copy,
  Check,
  AlertTriangle,
  Shield,
  Target,
  Layers,
  CheckCircle2,
  Circle,
  BookOpen,
  Trash2,
  Sparkles,
  HelpCircle,
  ExternalLink
} from "lucide-react";
import {
  generateWarRoomBriefing,
  getWarRoomBriefings,
  toggleWarRoomItem,
  deleteWarRoomBriefing
} from "../services/warRoomService";
import { getSavedSelfIntros } from "../services/resumeIntroService";
import speechEngine from "../utils/speechSynthesis";
import { useToast } from "../context/ToastContext";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  PageHeader,
  Modal,
  Input,
  Textarea,
  Select,
  ProgressBar,
  EmptyState,
  ConfirmModal
} from "../components/ui";

const formatCountdown = (sec = 0) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
};

export const WarRoomPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [briefings, setBriefings] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selfIntros, setSelfIntros] = useState([]);

  // Setup modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [targetRole, setTargetRole] = useState("Junior MERN / Full Stack Developer");
  const [minutesAvailable, setMinutesAvailable] = useState(30);
  const [selectedIntroId, setSelectedIntroId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [generating, setGenerating] = useState(false);

  // Live countdown timer
  const [secondsLeft, setSecondsLeft] = useState(1800);
  const [timerRunning, setTimerRunning] = useState(false);

  // Audio & Copy states
  const [speakingKey, setSpeakingKey] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadInitial();
    return () => {
      speechEngine.stop();
    };
  }, []);

  const loadInitial = async () => {
    try {
      setLoading(true);
      const [bRes, iRes] = await Promise.allSettled([getWarRoomBriefings(), getSavedSelfIntros()]);
      if (bRes.status === "fulfilled" && bRes.value?.success) {
        const list = bRes.value.briefings || [];
        setBriefings(list);
        if (list[0]) {
          setActive(list[0]);
          setSecondsLeft((list[0].minutesAvailable || 30) * 60);
        }
      }
      if (iRes.status === "fulfilled" && iRes.value?.success) {
        const intros = iRes.value.intros || [];
        setSelfIntros(intros);
        if (intros[0]?._id) setSelectedIntroId(intros[0]._id);
      }
    } catch {
      toast.error("Could not load War-Room briefings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const handleSelectBriefing = (b) => {
    speechEngine.stop();
    setSpeakingKey("");
    setActive(b);
    setTimerRunning(false);
    setSecondsLeft((b.minutesAvailable || 30) * 60);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) {
      toast.warning("Enter the target Company Name.");
      return;
    }
    try {
      setGenerating(true);
      const res = await generateWarRoomBriefing({
        companyName: companyName.trim(),
        targetRole: targetRole.trim() || "Software Developer",
        minutesAvailable: Number(minutesAvailable) || 30,
        jobDescription,
        selfIntroId: selectedIntroId
      });
      if (res?.success && res.briefing) {
        setBriefings((prev) => [res.briefing, ...prev]);
        handleSelectBriefing(res.briefing);
        setCreateOpen(false);
        setCompanyName("");
        setJobDescription("");
        toast.success(`War-Room ready for ${res.briefing.companyName}!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to generate War-Room sheet.");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleItem = async (section, itemId) => {
    if (!active?._id || !itemId) return;
    try {
      const res = await toggleWarRoomItem(active._id, { section, itemId });
      if (res?.success && res.briefing) {
        setActive(res.briefing);
        setBriefings((prev) => prev.map((b) => (b._id === res.briefing._id ? res.briefing : b)));
      }
    } catch {
      toast.error("Could not update checklist item.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?._id) return;
    try {
      setDeleting(true);
      await deleteWarRoomBriefing(deleteTarget._id);
      const remaining = briefings.filter((b) => b._id !== deleteTarget._id);
      setBriefings(remaining);
      if (active?._id === deleteTarget._id) {
        speechEngine.stop();
        setSpeakingKey("");
        setTimerRunning(false);
        const nextBrief = remaining[0] || null;
        setActive(nextBrief);
        setSecondsLeft((nextBrief?.minutesAvailable || 30) * 60);
      }
      setDeleteTarget(null);
      toast.success("Briefing deleted.");
    } catch {
      toast.error("Could not delete briefing.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSpeak = (key, text) => {
    if (!text) return;
    if (speakingKey === key) {
      speechEngine.stop();
      setSpeakingKey("");
      return;
    }
    setSpeakingKey(key);
    speechEngine.speak(text, {
      rate: 0.94,
      onEnd: () => setSpeakingKey(""),
      onError: () => setSpeakingKey("")
    });
  };

  const handleCopy = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      toast.error("Copy failed.");
    }
  };

  const progressStats = useMemo(() => {
    if (!active) return { done: 0, total: 0, pct: 0 };
    const weak = active.weakQuestions || [];
    const traps = active.trapQuestions || [];
    const checks = active.checklist || [];
    const total = weak.length + traps.length + checks.length;
    const done =
      weak.filter((i) => i.reviewed).length +
      traps.filter((i) => i.reviewed).length +
      checks.filter((i) => i.done).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done, total, pct };
  }, [active]);

  if (loading) {
    return <DocumentScannerLoader message="Loading Pre-Interview War-Room..." fullScreen={false} />;
  }

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-5 font-sans">
      <PageHeader
        breadcrumb="INTERVIEW PREP // EMERGENCY WAR-ROOM"
        title="Pre-Interview War-Room"
        description="Have an interview in 15–60 minutes? Enter the company & JD to get one focused revision sheet built from your weak spots, project defenses & top JD traps."
        actions={
          <Button
            variant="indigo"
            size="sm"
            icon={Plus}
            onClick={() => setCreateOpen(true)}
          >
            New War-Room
          </Button>
        }
      />

      {/* Compact Saved Briefings Switcher */}
      {briefings.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 shrink-0">
            Briefings ({briefings.length}):
          </span>
          <div className="flex items-center gap-2">
            {briefings.map((b) => {
              const isSelected = active?._id === b._id;
              return (
                <div
                  key={b._id}
                  onClick={() => handleSelectBriefing(b)}
                  className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors flex items-center gap-2 shrink-0 ${
                    isSelected
                      ? "bg-[#171B26] border-indigo-500/50 text-zinc-100"
                      : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200"
                  }`}
                >
                  <span className="text-xs font-semibold truncate max-w-[160px]">{b.companyName}</span>
                  <span className="text-[10px] font-mono text-amber-400">{b.minutesAvailable}m</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(b);
                    }}
                    className="p-0.5 text-zinc-500 hover:text-rose-400 cursor-pointer"
                    title="Delete briefing"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!active ? (
        <EmptyState
          icon={Flame}
          title="No Emergency Briefing Active"
          description="Paste the Company Name, Role, Time Left (15 / 30 / 60 min), and Job Description to build your single-screen pre-call revision sheet."
          actionLabel="Create War-Room Sheet"
          actionIcon={Sparkles}
          actionVariant="indigo"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="space-y-5">
          {/* Top Tactical Bar: Countdown + Readiness + Anti-Freeze Line */}
          <Card className="border-indigo-500/30 bg-[#0E1015]">
            <CardContent className="py-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-white truncate">{active.companyName}</h2>
                    <Badge variant="accent" size="sm">{active.targetRole}</Badge>
                    <Badge variant="warning" size="sm">{active.minutesAvailable} Min Sprint</Badge>
                  </div>
                  {active.matchedKeywords?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono uppercase text-zinc-500">JD Stack:</span>
                      {active.matchedKeywords.map((kw, i) => (
                        <Badge key={i} variant="neutral" size="sm">{kw}</Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Countdown Controls */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <div className="px-3 py-1.5 rounded-lg bg-[#08090C] border border-white/[0.1] flex items-center gap-2">
                    <Clock size={14} className={secondsLeft <= 300 ? "text-rose-400 animate-pulse" : "text-amber-400"} />
                    <span className={`font-mono text-base font-bold ${secondsLeft <= 300 ? "text-rose-300" : "text-white"}`}>
                      {formatCountdown(secondsLeft)}
                    </span>
                  </div>
                  <Button
                    variant={timerRunning ? "warning" : "success"}
                    size="sm"
                    icon={timerRunning ? Pause : Play}
                    onClick={() => setTimerRunning((p) => !p)}
                  >
                    {timerRunning ? "Pause" : "Start Timer"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={RotateCcw}
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft((active.minutesAvailable || 30) * 60);
                    }}
                    title="Reset Countdown"
                    className="h-8 w-8 p-0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-white/[0.06] items-center">
                <div className="lg:col-span-5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-400">War-Room Readiness</span>
                    <span className="text-emerald-400 font-semibold">
                      {progressStats.done}/{progressStats.total} items ({progressStats.pct}%)
                    </span>
                  </div>
                  <ProgressBar value={progressStats.pct} size="xs" variant={progressStats.pct >= 90 ? "success" : "accent"} />
                </div>

                <div className="lg:col-span-7 px-3 py-2 rounded-lg bg-rose-500/[0.06] border border-rose-500/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield size={14} className="text-rose-400 shrink-0" />
                    <span className="text-xs text-rose-100 truncate" title={active.calmAnchor}>
                      {active.calmAnchor}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={speakingKey === "calm" ? VolumeX : Volume2}
                    onClick={() => handleSpeak("calm", active.calmAnchor)}
                    className="h-7 px-2 text-[11px] shrink-0 text-rose-300"
                  >
                    Listen
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Main 2-Column One-Screen Briefing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 7 COLS: Opening Hook + Top 5 JD Trap Questions + Weak-Spot Queue */}
            <div className="lg:col-span-7 space-y-5">
              {/* 1. Tailored 30s Opening Hook */}
              <Card>
                <CardHeader className="pb-2.5 flex flex-row flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Target size={15} className="text-indigo-400" />
                      <span>1. Tailored 30s Opening Hook</span>
                    </CardTitle>
                    <CardDescription>First 30 seconds tuned for {active.companyName}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={speakingKey === "hook" ? VolumeX : Volume2}
                      onClick={() => handleSpeak("hook", active.openingHook?.script30s)}
                    >
                      {speakingKey === "hook" ? "Stop" : "Listen"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={copiedKey === "hook" ? Check : Copy}
                      onClick={() => handleCopy("hook", active.openingHook?.script30s)}
                    >
                      {copiedKey === "hook" ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] text-xs sm:text-sm text-zinc-100 leading-relaxed">
                    {active.openingHook?.script30s}
                  </p>
                  {active.openingHook?.cueBullets?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {active.openingHook.cueBullets.map((cue, idx) => (
                        <div key={idx} className="px-2.5 py-1.5 rounded bg-[#08090C] border border-white/[0.06] text-[11px] text-zinc-300">
                          • {cue}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 2. Top 5 JD Trap Questions */}
              <Card>
                <CardHeader className="pb-2.5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle size={15} className="text-amber-400" />
                    <span>2. Top {active.trapQuestions?.length || 0} JD Trap Questions</span>
                  </CardTitle>
                  <CardDescription>High-probability technical & trick questions from this JD</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(active.trapQuestions || []).map((t, idx) => (
                    <div
                      key={t._id || idx}
                      className={`p-3.5 rounded-lg border transition-colors space-y-2 ${
                        t.reviewed
                          ? "bg-emerald-500/[0.04] border-emerald-500/25"
                          : "bg-[#08090C] border-white/[0.08]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleItem("trapQuestions", t._id)}
                          className="flex items-start gap-2 text-left cursor-pointer flex-1 min-w-0"
                        >
                          {t.reviewed ? (
                            <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Circle size={16} className="text-zinc-500 shrink-0 mt-0.5" />
                          )}
                          <span className={`text-xs sm:text-sm font-semibold ${t.reviewed ? "line-through text-zinc-400" : "text-white"}`}>
                            Q{idx + 1}. {t.question}
                          </span>
                        </button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={speakingKey === `trap-${idx}` ? VolumeX : Volume2}
                          onClick={() => handleSpeak(`trap-${idx}`, `${t.question}. ${t.crispAnswer}`)}
                          className="h-7 w-7 p-0 shrink-0 text-zinc-400"
                          title="Read aloud"
                        />
                      </div>

                      <p className="text-xs text-zinc-200 leading-relaxed pl-6">
                        {t.crispAnswer}
                      </p>

                      {t.avoidMistake && (
                        <div className="ml-6 px-2.5 py-1.5 rounded bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-200">
                          <span className="font-mono font-bold text-rose-400">AVOID: </span>
                          {t.avoidMistake}
                        </div>
                      )}
                      {t.marathiHint && (
                        <div className="ml-6 px-2.5 py-1.5 rounded bg-amber-500/[0.06] border border-amber-500/20 text-[11px] text-amber-200">
                          💡 {t.marathiHint}
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* 3. Your Weak-Spot Rescue Queue (from InterviewHub sets) */}
              <Card>
                <CardHeader className="pb-2.5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Flame size={15} className="text-rose-400" />
                    <span>3. Your Weak-Spot Rescue Queue ({active.weakQuestions?.length || 0})</span>
                  </CardTitle>
                  <CardDescription>Low-score or unmastered questions pulled from your Interview Hub sets</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {(!active.weakQuestions || active.weakQuestions.length === 0) ? (
                    <p className="text-xs text-zinc-500">
                      No weak or unmastered questions found matching this JD yet — great job!
                    </p>
                  ) : (
                    active.weakQuestions.map((w, idx) => (
                      <div
                        key={w._id || idx}
                        className={`p-3 rounded-lg border space-y-1.5 ${
                          w.reviewed
                            ? "bg-emerald-500/[0.04] border-emerald-500/25"
                            : "bg-[#08090C] border-white/[0.08]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleItem("weakQuestions", w._id)}
                            className="flex items-start gap-2 text-left cursor-pointer flex-1 min-w-0"
                          >
                            {w.reviewed ? (
                              <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Circle size={15} className="text-zinc-500 shrink-0 mt-0.5" />
                            )}
                            <span className={`text-xs font-semibold ${w.reviewed ? "line-through text-zinc-400" : "text-zinc-100"}`}>
                              {w.question}
                            </span>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {w.lastScore !== null && w.lastScore !== undefined && (
                              <Badge variant="danger" size="sm">Last: {w.lastScore}%</Badge>
                            )}
                            <Badge variant="neutral" size="sm">{w.category}</Badge>
                          </div>
                        </div>
                        <p className="text-xs text-zinc-300 leading-relaxed pl-6">{w.answer}</p>
                        {w.marathiHint && (
                          <p className="text-[11px] text-amber-300/90 pl-6">💡 {w.marathiHint}</p>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* RIGHT 5 COLS: Project Defense + Related Notes + Questions for HR + Checklist */}
            <div className="lg:col-span-5 space-y-5">
              {/* 4. Project Defense Cheat Sheet */}
              <Card>
                <CardHeader className="pb-2.5">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Layers size={15} className="text-emerald-400" />
                    <span>4. Project Defense Sheet</span>
                  </CardTitle>
                  <CardDescription>Pitch + likely cross-questions on your real projects</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(active.projectDefense || []).map((p, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2">
                      <div className="text-xs font-bold text-emerald-400">{p.projectName}</div>
                      <p className="text-xs text-zinc-200 leading-relaxed">{p.pitch}</p>
                      {p.toughCrossQuestion && (
                        <div className="pt-2 border-t border-white/[0.06] space-y-1">
                          <div className="text-[11px] font-semibold text-amber-300">
                            Cross-Q: {p.toughCrossQuestion}
                          </div>
                          <div className="text-[11px] text-zinc-300 leading-relaxed">
                            {p.suggestedAnswer}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* 5. Related Library Notes */}
              {active.relatedDocs?.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs uppercase font-mono tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <BookOpen size={13} className="text-sky-400" />
                      <span>Quick Library Links</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {active.relatedDocs.map((d, idx) => (
                      <button
                        key={d.documentId || idx}
                        type="button"
                        onClick={() => navigate(`/document/${d.documentId}`)}
                        className="w-full p-2.5 rounded-lg bg-[#08090C] border border-white/[0.06] hover:border-sky-500/40 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <span className="text-xs text-zinc-200 truncate">{d.title}</span>
                        <ExternalLink size={12} className="text-sky-400 shrink-0" />
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* 6. Questions to Ask Interviewer */}
              {active.questionsToAskHr?.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs uppercase font-mono tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <HelpCircle size={13} className="text-indigo-400" />
                      <span>Ask the Interviewer (End of Call)</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {active.questionsToAskHr.map((q, idx) => (
                      <div key={idx} className="p-2.5 rounded bg-[#08090C] border border-white/[0.06] text-xs text-zinc-200">
                        {idx + 1}. {q}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* 7. Last-5-Min Readiness Checklist */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs uppercase font-mono tracking-wider text-zinc-400">
                    Final Pre-Call Checklist
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5">
                  {(active.checklist || []).map((c, idx) => (
                    <button
                      key={c._id || idx}
                      type="button"
                      onClick={() => handleToggleItem("checklist", c._id)}
                      className="w-full p-2.5 rounded bg-[#08090C] border border-white/[0.06] hover:border-white/[0.14] flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      {c.done ? (
                        <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                      ) : (
                        <Circle size={15} className="text-zinc-500 shrink-0" />
                      )}
                      <span className={`text-xs ${c.done ? "line-through text-zinc-500" : "text-zinc-200"}`}>
                        {c.label}
                      </span>
                    </button>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Setup New War-Room Briefing Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Emergency War-Room"
        icon={Flame}
        description="Generates a 1-screen pre-call revision sheet from your Weak Questions, Self-Intro projects & target JD."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleGenerate} className="space-y-4">
          <Input
            label="Company Name"
            required
            placeholder="e.g. TCS, Infosys, Razorpay, Local Startup"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />

          <Input
            label="Target Role"
            placeholder="e.g. Junior MERN Stack Developer"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Time Left Before Interview"
              value={String(minutesAvailable)}
              onChange={(e) => setMinutesAvailable(Number(e.target.value))}
              options={[
                { value: "15", label: "15 Min (Ultra-Fast)" },
                { value: "30", label: "30 Min (Standard)" },
                { value: "60", label: "60 Min (Deep Prep)" }
              ]}
            />

            {selfIntros.length > 0 && (
              <Select
                label="Resume / Project Source"
                value={selectedIntroId}
                onChange={(e) => setSelectedIntroId(e.target.value)}
                options={selfIntros.map((s) => ({
                  value: s._id,
                  label: `${s.title} (${s.targetRole})`
                }))}
              />
            )}
          </div>

          <Textarea
            label="Paste Job Description (Optional but Recommended)"
            rows={5}
            placeholder="Paste job requirements/skills here so AI detects exact JD Trap Questions & matching Weak Spots..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            className="text-xs"
          />

          <div className="pt-2 flex justify-end gap-2 border-t border-white/[0.08]">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="indigo" size="sm" icon={Sparkles} loading={generating}>
              Generate War-Room Sheet
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete War-Room Briefing"
        description={`Delete briefing for "${deleteTarget?.companyName || ""}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};

export default WarRoomPage;
