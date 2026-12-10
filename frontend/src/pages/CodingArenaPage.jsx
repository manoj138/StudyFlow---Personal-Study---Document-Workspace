import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Lightbulb,
  Lock,
  Unlock,
  Terminal,
  Send,
  AlertTriangle,
  Code2,
  Bug,
  Layers
} from "lucide-react";
import {
  getCodingDrillById,
  revealCodingDrillSolution,
  submitCodingDrill
} from "../services/codingLabService";
import { runDrillTests } from "../utils/codeRunner";
import { Button, Badge, Card, Kbd } from "../components/ui";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import { useToast } from "../context/ToastContext";

const formatTimer = (sec = 0) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
};

const MODE_LABELS = {
  write_scratch: { label: "Write From Scratch", variant: "accent", icon: Code2 },
  bug_hunt: { label: "Bug Hunt", variant: "danger", icon: Bug },
  fill_logic: { label: "Fill Missing Logic", variant: "warning", icon: Layers }
};

export const CodingArenaPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [drill, setDrill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");

  // Anti-Vibe Detox controls
  const [detoxStrict, setDetoxStrict] = useState(true);
  const [pasteBlockedCount, setPasteBlockedCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Hints & Solution
  const [revealedHints, setRevealedHints] = useState(0);
  const [referenceSolution, setReferenceSolution] = useState("");
  const [loadingSolution, setLoadingSolution] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  // Test Run & Submission state
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [localRunsCount, setLocalRunsCount] = useState(0);
  const [savedNotice, setSavedNotice] = useState("");

  const textareaRef = useRef(null);
  const gutterRef = useRef(null);

  useEffect(() => {
    loadDrill();
  }, [id]);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [id]);

  const loadDrill = async () => {
    try {
      setLoading(true);
      setRunResult(null);
      setReferenceSolution("");
      setShowSolution(false);
      setRevealedHints(0);
      setLocalRunsCount(0);
      setElapsedSeconds(0);
      setPasteBlockedCount(0);
      setSavedNotice("");

      const res = await getCodingDrillById(id);
      if (res?.success && res.drill) {
        setDrill(res.drill);
        setCode(res.drill.progress?.lastSubmittedCode || res.drill.starterCode || "");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not load coding drill.");
    } finally {
      setLoading(false);
    }
  };

  const handleRunTests = async () => {
    if (!drill || running) return null;
    setRunning(true);
    setSavedNotice("");
    const result = await runDrillTests(code, drill.testSuiteCode, {
      track: drill.track,
      language: drill.language
    });
    setRunResult(result);
    setLocalRunsCount((c) => c + 1);
    setRunning(false);
    return result;
  };

  const handleSubmit = async () => {
    if (!drill || submitting) return;
    try {
      setSubmitting(true);
      const latestResult = await handleRunTests();
      if (!latestResult) return;

      const res = await submitCodingDrill(drill.id, {
        code,
        passed: latestResult.allPassed,
        durationSeconds: elapsedSeconds,
        pasteBlockedCount,
        hintsUsedCount: revealedHints,
        usedSolution: Boolean(referenceSolution)
      });

      if (res?.success) {
        setSavedNotice(res.message || "Progress saved!");
        if (latestResult.allPassed) {
          toast.success(res.message || "All tests passed & saved!");
        } else {
          toast.info("Attempt recorded — fix failing tests and resubmit.");
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not submit drill.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockSolution = async () => {
    if (!drill) return;
    if (referenceSolution) {
      setShowSolution((prev) => !prev);
      return;
    }
    try {
      setLoadingSolution(true);
      const res = await revealCodingDrillSolution(drill.id);
      if (res?.success && res.referenceSolution) {
        setReferenceSolution(res.referenceSolution);
        setShowSolution(true);
      }
    } catch {
      toast.error("Could not load reference solution.");
    } finally {
      setLoadingSolution(false);
    }
  };

  const handleResetStarter = () => {
    if (!drill) return;
    setCode(drill.starterCode || "");
    setRunResult(null);
    setSavedNotice("");
  };

  const handleEditorPaste = (e) => {
    if (!detoxStrict) return;
    e.preventDefault();
    setPasteBlockedCount((c) => c + 1);
    toast.warning("Detox Mode: Paste is disabled! Type the code manually to rebuild muscle memory.");
  };

  const handleEditorKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleRunTests();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextVal = code.slice(0, start) + "  " + code.slice(end);
      setCode(nextVal);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const syncGutterScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  if (loading) {
    return <DocumentScannerLoader message="Loading Coding Arena..." fullScreen={true} />;
  }

  if (!drill) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-zinc-400 space-y-4">
        <p className="text-sm">Coding drill not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate("/coding-lab")}>
          Back to Coding Lab
        </Button>
      </div>
    );
  }

  const modeInfo = MODE_LABELS[drill.mode] || MODE_LABELS.write_scratch;
  const ModeIcon = modeInfo.icon;
  const lines = code.split("\n");
  const targetSec = (drill.estimatedMinutes || 15) * 60;
  const remainingSec = Math.max(0, targetSec - elapsedSeconds);
  const canRevealSolution = localRunsCount > 0 || elapsedSeconds >= 120 || drill.progress?.lastPassed;

  return (
    <div className="h-[100dvh] flex flex-col bg-[#08090C] text-zinc-100 overflow-hidden font-sans">
      {/* Focus Top Header */}
      <header className="bg-[#0E1015] border-b border-white/[0.08] px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate("/coding-lab")}
            className="h-8 w-8 p-0 shrink-0"
            title="Back to Coding Lab"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-xs sm:text-sm font-semibold text-zinc-100 truncate max-w-[260px] sm:max-w-md">
                {drill.title}
              </h1>
              <Badge variant={modeInfo.variant} size="sm" icon={ModeIcon}>
                {modeInfo.label}
              </Badge>
              <Badge variant="neutral" size="sm">
                {drill.stackName || drill.track}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDetoxStrict((prev) => !prev)}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors ${
              detoxStrict
                ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                : "bg-zinc-900 border-white/[0.08] text-zinc-400"
            }`}
            title="Toggle copy-paste lock in editor"
          >
            <ShieldAlert size={12} />
            <span>{detoxStrict ? "Detox: No Paste" : "Paste Allowed"}</span>
          </button>

          <div className="px-2.5 py-1 rounded-md bg-[#08090C] border border-white/[0.08] text-[11px] font-mono text-zinc-300 flex items-center gap-1.5">
            <Clock size={12} className={remainingSec === 0 ? "text-rose-400" : "text-indigo-400"} />
            <span>{formatTimer(elapsedSeconds)}</span>
            <span className="text-zinc-600">/ {drill.estimatedMinutes}m</span>
          </div>

          <Button variant="outline" size="sm" icon={RotateCcw} onClick={handleResetStarter}>
            <span className="hidden sm:inline">Reset</span>
          </Button>

          <Button variant="secondary" size="sm" icon={Play} loading={running} onClick={handleRunTests}>
            Run Tests
          </Button>

          <Button variant="indigo" size="sm" icon={Send} loading={submitting} onClick={handleSubmit}>
            Submit & Save
          </Button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left Pane: English + Marathi Brief, Test Results, Hints, Solution */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/[0.08] overflow-y-auto p-4 sm:p-5 space-y-5 bg-[#0B0D12]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              <span>Problem Brief</span>
              <span>{drill.difficulty}</span>
            </div>
            <div className="p-4 rounded-lg bg-[#0E1015] border border-white/[0.08] text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {drill.prompt}
            </div>

            {drill.marathiExplanation && (
              <div className="p-3.5 rounded-lg bg-indigo-500/[0.07] border border-indigo-500/25 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-300">
                  मराठी स्पष्टीकरण
                </div>
                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                  {drill.marathiExplanation}
                </p>
              </div>
            )}
          </div>

          {savedNotice && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={14} /> {savedNotice}
              </span>
              <div className="flex items-center gap-2">
                {drill.nextDrillId && (
                  <Button
                    variant="indigo"
                    size="sm"
                    icon={ArrowRight}
                    onClick={() => navigate(`/coding-lab/${drill.nextDrillId}`)}
                  >
                    Next Task
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => navigate("/coding-lab")}>
                  Lab Hub
                </Button>
              </div>
            </div>
          )}

          {/* Test Cases Checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
              <span>Browser Test Suite</span>
              {runResult && (
                <span className={runResult.allPassed ? "text-emerald-400" : "text-rose-400"}>
                  {runResult.passedCount}/{runResult.totalCount} Passed ({runResult.executionTimeMs}ms)
                </span>
              )}
            </div>

            {!runResult ? (
              <div className="p-3.5 rounded-lg bg-[#0E1015] border border-dashed border-white/[0.1] text-xs text-zinc-400">
                Write your code manually on the right and click <strong className="text-zinc-200">Run Tests</strong> (or press <Kbd>Ctrl+Enter</Kbd>).
              </div>
            ) : runResult.compileError ? (
              <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-400">
                  <XCircle size={14} /> Syntax / Compile Error
                </div>
                <p className="whitespace-pre-wrap">{runResult.compileError}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {runResult.results.map((tc, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      tc.passed
                        ? "bg-emerald-500/[0.06] border-emerald-500/25 text-emerald-200"
                        : "bg-rose-500/[0.06] border-rose-500/25 text-rose-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-medium">
                      <span className="flex items-center gap-2">
                        {tc.passed ? (
                          <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span>{tc.name}</span>
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">{tc.durationMs}ms</span>
                    </div>
                    {tc.error && (
                      <div className="pl-6 text-[11px] font-mono text-rose-300 whitespace-pre-wrap">
                        {tc.error}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Progressive Hints */}
          {Array.isArray(drill.hints) && drill.hints.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Lightbulb size={12} className="text-amber-400" />
                  Hints ({revealedHints}/{drill.hints.length})
                </span>
                {revealedHints < drill.hints.length && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRevealedHints((h) => h + 1)}
                    className="text-xs text-amber-300"
                  >
                    Reveal Hint #{revealedHints + 1}
                  </Button>
                )}
              </div>

              {revealedHints > 0 && (
                <div className="space-y-1.5">
                  {drill.hints.slice(0, revealedHints).map((hint, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-md bg-amber-500/[0.06] border border-amber-500/20 text-xs text-amber-100"
                    >
                      <span className="font-mono text-amber-400 mr-1.5">#{i + 1}</span>
                      {hint}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reference Solution Gate */}
          <Card className="p-3.5 space-y-2.5 bg-[#0E1015]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                {canRevealSolution ? <Unlock size={13} className="text-indigo-400" /> : <Lock size={13} className="text-zinc-500" />}
                <span>Reference Solution</span>
              </span>
              <Button
                variant="outline"
                size="sm"
                loading={loadingSolution}
                disabled={!canRevealSolution}
                onClick={handleUnlockSolution}
              >
                {showSolution ? "Hide Solution" : referenceSolution ? "Show Solution" : "Unlock Solution"}
              </Button>
            </div>
            {!canRevealSolution && (
              <p className="text-[11px] font-mono text-zinc-500">
                Run tests at least once (or practice for 2 minutes) before unlocking the answer.
              </p>
            )}
            {showSolution && referenceSolution && (
              <pre className="p-3 rounded-md bg-[#08090C] border border-white/[0.08] text-xs font-mono text-emerald-200 overflow-x-auto leading-relaxed">
                <code>{referenceSolution}</code>
              </pre>
            )}
          </Card>
        </div>

        {/* Right Pane: Strict Detox Code Editor & Console */}
        <div className="lg:col-span-7 flex flex-col overflow-hidden bg-[#08090C]">
          <div className="px-4 py-2 bg-[#0E1015] border-b border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-400 shrink-0">
            <span className="flex items-center gap-2">
              <Terminal size={13} className="text-indigo-400" />
              <span>manual-editor.{drill.language === "typescript" ? "ts" : "js"}</span>
            </span>
            <div className="flex items-center gap-3">
              {pasteBlockedCount > 0 && (
                <span className="text-amber-400 flex items-center gap-1">
                  <AlertTriangle size={12} /> {pasteBlockedCount} paste blocked
                </span>
              )}
              <span className="hidden sm:inline text-zinc-500">Tab = 2 spaces • Ctrl+Enter = Run</span>
            </div>
          </div>

          <div className="flex-1 flex min-h-0 overflow-hidden font-mono text-xs sm:text-[13px] relative">
            <div
              ref={gutterRef}
              className="w-11 py-3.5 pr-2.5 text-right select-none text-zinc-600 bg-[#0A0C10] border-r border-white/[0.06] overflow-hidden shrink-0 leading-6"
            >
              {lines.map((_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={syncGutterScroll}
              onPaste={handleEditorPaste}
              onKeyDown={handleEditorKeyDown}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              className="flex-1 w-full h-full p-3.5 bg-transparent text-zinc-100 font-mono text-xs sm:text-[13px] leading-6 resize-none focus:outline-none overflow-auto"
              placeholder="// Write your solution manually..."
            />
          </div>

          {runResult?.logs?.length > 0 && (
            <div className="max-h-40 overflow-y-auto border-t border-white/[0.08] bg-[#0B0D12] p-3 space-y-1 font-mono text-xs shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Console Output
              </div>
              {runResult.logs.map((log, i) => (
                <div
                  key={i}
                  className={
                    log.type === "error"
                      ? "text-rose-300"
                      : log.type === "warn"
                      ? "text-amber-300"
                      : "text-zinc-300"
                  }
                >
                  {log.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CodingArenaPage;
