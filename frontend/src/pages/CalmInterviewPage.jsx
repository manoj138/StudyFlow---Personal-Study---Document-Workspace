import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  Wind,
  Zap,
  Timer,
  LifeBuoy,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Layers,
  Copy,
  Check,
  Shuffle,
  Maximize2,
  Minimize2
} from "lucide-react";
import { getCalmDrillPack, submitCalmCoachSession } from "../services/calmCoachService";
import speechEngine from "../utils/speechSynthesis";
import { useSpeechRecognition } from "../utils/speechRecognition";
import { InterviewJourneyBar } from "../components/interview/InterviewJourneyBar";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  PageHeader,
  SegmentedTabs,
  MetricCard,
  ProgressBar,
  ReadinessRing
} from "../components/ui";

const COACH_TABS = [
  { id: "warmup", label: "2-Min Calm Warm-Up", icon: Wind },
  { id: "freeze", label: "5-Sec Start Drill", icon: Zap },
  { id: "simulator", label: "3-Q Pressure Sim", icon: Timer },
  { id: "rescue", label: "Panic Rescue Phrases", icon: LifeBuoy }
];

const BREATH_PHASES = [
  { label: "Breathe In Slowly", subtext: "Inhale gently through your nose", seconds: 4, scale: "scale-110 border-emerald-400 bg-emerald-500/15 text-emerald-300" },
  { label: "Hold Gently", subtext: "Keep your shoulders relaxed", seconds: 4, scale: "scale-110 border-cyan-400 bg-cyan-500/15 text-cyan-300" },
  { label: "Breathe Out", subtext: "Exhale slowly and release tension", seconds: 4, scale: "scale-95 border-indigo-400 bg-indigo-500/10 text-indigo-300" },
  { label: "Relax & Hold", subtext: "Feel calm before the next breath", seconds: 4, scale: "scale-95 border-zinc-600 bg-white/[0.03] text-zinc-300" }
];

export const CalmInterviewPage = () => {
  const [activeTab, setActiveTab] = useState("freeze");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Pack data from backend
  const [drills, setDrills] = useState([]);
  const [rescuePhrases, setRescuePhrases] = useState([]);
  const [selfIntroWarmup, setSelfIntroWarmup] = useState("");
  const [recentSessions, setRecentSessions] = useState([]);

  // Shared audio state
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  // Mic hook (stable config without inline callback so SpeechRecognition never resets mid-speech)
  const {
    isListening,
    transcript,
    interimTranscript,
    error: micError,
    isSupported: micSupported,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript
  } = useSpeechRecognition({ lang: "en-US" });

  const liveSpokenText = `${transcript} ${interimTranscript}`.trim();

  // ---------------------------
  // TAB 1: 4-4-4 BOX BREATHING
  // ---------------------------
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathTotalSec, setBreathTotalSec] = useState(64);
  const [breathPhaseIdx, setBreathPhaseIdx] = useState(0);
  const [breathPhaseTick, setBreathPhaseTick] = useState(4);

  // ---------------------------
  // TAB 2: 5-SEC FREEZE DRILL
  // ---------------------------
  const [drillIdx, setDrillIdx] = useState(0);
  const [selectedDrillCategory, setSelectedDrillCategory] = useState("all");
  const [drillStage, setDrillStage] = useState("idle"); // idle | ai_speaking | countdown_5s | active_speaking | review
  const [countdown5, setCountdown5] = useState(5);
  const [reactionTimeSec, setReactionTimeSec] = useState(null);
  const [showStarterCue, setShowStarterCue] = useState(false);
  const [showFormulaBoxes, setShowFormulaBoxes] = useState(false);
  const [drillReviewResult, setDrillReviewResult] = useState(null);
  const [savingDrill, setSavingDrill] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [curveballMode, setCurveballMode] = useState(false);
  const [curveballActive, setCurveballActive] = useState(false);
  const [curveballSecLeft, setCurveballSecLeft] = useState(10);

  // ---------------------------
  // TAB 3: NON-STOP 3-Q SIMULATOR
  // ---------------------------
  const [simQueue, setSimQueue] = useState([]);
  const [simIdx, setSimIdx] = useState(0);
  const [simStage, setSimStage] = useState("intro"); // intro | ai_speaking | running | evaluating | report
  const [simSecLeft, setSimSecLeft] = useState(45);
  const [simStartCountdown, setSimStartCountdown] = useState(5);
  const [simCapturedItems, setSimCapturedItems] = useState([]);
  const [simFinalSession, setSimFinalSession] = useState(null);

  // Timing & anti-stale refs
  const timerStartMsRef = useRef(null);
  const firstWordTimeRef = useRef(null);
  const aiSpeakSafetyTimerRef = useRef(null);
  const latestSpokenRef = useRef("");

  useEffect(() => {
    latestSpokenRef.current = liveSpokenText;
  }, [liveSpokenText]);

  // Load pack on mount
  useEffect(() => {
    fetchDrillPack();
    return () => {
      cleanupAllAudioAndTimers();
    };
  }, []);

  const cleanupAllAudioAndTimers = () => {
    speechEngine.stop();
    stopListening();
    setIsSpeakingAudio(false);
    if (aiSpeakSafetyTimerRef.current) {
      clearTimeout(aiSpeakSafetyTimerRef.current);
      aiSpeakSafetyTimerRef.current = null;
    }
  };

  const fetchDrillPack = async () => {
    try {
      setLoading(true);
      const res = await getCalmDrillPack();
      if (res?.success) {
        setDrills(res.drills || []);
        setRescuePhrases(res.rescuePhrases || []);
        setSelfIntroWarmup(res.selfIntroWarmup || "");
        setRecentSessions(res.recentSessions || []);
      }
    } catch (err) {
      console.error("Failed to fetch Calm Coach drill pack:", err);
      setErrorMsg("Could not load Calm Interview Coach drills. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  // Detect user's VERY FIRST spoken or typed word during countdown/speaking stages
  useEffect(() => {
    if (!firstWordTimeRef.current && liveSpokenText.length >= 2) {
      if (
        (activeTab === "freeze" && (drillStage === "countdown_5s" || drillStage === "active_speaking")) ||
        (activeTab === "simulator" && simStage === "running")
      ) {
        firstWordTimeRef.current = Date.now();
        const elapsed = timerStartMsRef.current
          ? Math.max(0.2, Number(((firstWordTimeRef.current - timerStartMsRef.current) / 1000).toFixed(1)))
          : 1.5;

        if (activeTab === "freeze") {
          setReactionTimeSec(elapsed);
          setDrillStage("active_speaking");
        }
      }
    }
  }, [liveSpokenText, activeTab, drillStage, simStage]);

  // Box Breathing Interval
  useEffect(() => {
    if (!breathingActive) return;
    const interval = setInterval(() => {
      setBreathTotalSec((prev) => {
        if (prev <= 1) {
          setBreathingActive(false);
          return 0;
        }
        return prev - 1;
      });
      setBreathPhaseTick((prevTick) => {
        if (prevTick <= 1) {
          setBreathPhaseIdx((idx) => (idx + 1) % BREATH_PHASES.length);
          return 4;
        }
        return prevTick - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [breathingActive]);

  // 5-Sec Freeze Drill Countdown Interval
  useEffect(() => {
    if (drillStage !== "countdown_5s") return;
    const interval = setInterval(() => {
      setCountdown5((prev) => {
        if (prev <= 1) {
          // 5 seconds elapsed cleanly without word — trigger Lifeline Starter!
          setShowStarterCue(true);
          setDrillStage("active_speaking");
          return 0;
        }
        if (prev <= 2) {
          // Reveal gentle starter hint right around 3.5s so user never freezes
          setShowStarterCue(true);
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [drillStage]);

  // Non-Stop 3-Q Simulator Interval
  useEffect(() => {
    if (simStage !== "running") return;
    const interval = setInterval(() => {
      setSimStartCountdown((prevStart) => (prevStart > 0 ? prevStart - 1 : 0));
      setSimSecLeft((prevLeft) => (prevLeft > 0 ? prevLeft - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [simStage, simIdx]);

  // Auto-advance simulator safely outside state updater when timer hits 0
  useEffect(() => {
    if (simStage === "running" && simSecLeft === 0) {
      advanceSimulatorQuestion();
    }
  }, [simStage, simSecLeft]);

  // Tab Change Hygiene
  const handleTabChange = (nextTab) => {
    cleanupAllAudioAndTimers();
    setBreathingActive(false);
    setDrillStage("idle");
    if (simStage !== "report") setSimStage("intro");
    resetTranscript();
    setActiveTab(nextTab);
  };

  // Shared Speak helper for listening to phrases/answers
  const handlePlayAudio = (text) => {
    if (isSpeakingAudio) {
      speechEngine.stop();
      setIsSpeakingAudio(false);
      return;
    }
    if (!text) return;
    stopListening();
    setIsSpeakingAudio(true);
    speechEngine.speak(text, {
      rate: 0.92,
      onStart: () => setIsSpeakingAudio(true),
      onEnd: () => setIsSpeakingAudio(false),
      onError: () => setIsSpeakingAudio(false)
    });
  };

  const handleCopy = (id, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  // =====================================
  // FREEZE DRILL HANDLERS
  // =====================================
  const drillCategories = ["all", ...new Set(drills.map((d) => d.category).filter(Boolean))];
  const filteredDrills =
    selectedDrillCategory === "all"
      ? drills
      : drills.filter((d) => d.category === selectedDrillCategory);
  const currentDrill = filteredDrills[drillIdx] || filteredDrills[0] || null;

  const beginDrillCountdownAndMic = () => {
    if (aiSpeakSafetyTimerRef.current) {
      clearTimeout(aiSpeakSafetyTimerRef.current);
      aiSpeakSafetyTimerRef.current = null;
    }
    speechEngine.stop();
    setIsSpeakingAudio(false);
    timerStartMsRef.current = Date.now();
    firstWordTimeRef.current = null;
    setCountdown5(5);
    setDrillStage("countdown_5s");
    if (micSupported) {
      startListening();
    }
  };

  const handleStartFreezeDrill = () => {
    if (!currentDrill) return;
    cleanupAllAudioAndTimers();
    resetTranscript();
    setReactionTimeSec(null);
    setShowStarterCue(false);
    setShowFormulaBoxes(false);
    setDrillReviewResult(null);
    setCurveballActive(false);
    setCurveballSecLeft(10);

    if (speechEngine.isSupported) {
      setDrillStage("ai_speaking");
      setIsSpeakingAudio(true);
      // Safety fallback in case TTS callback doesn't fire
      const maxWaitMs = Math.min(8000, Math.max(2500, currentDrill.question.length * 75));
      aiSpeakSafetyTimerRef.current = setTimeout(beginDrillCountdownAndMic, maxWaitMs);

      speechEngine.speak(currentDrill.question, {
        rate: 0.95,
        onEnd: beginDrillCountdownAndMic,
        onError: beginDrillCountdownAndMic
      });
    } else {
      beginDrillCountdownAndMic();
    }
  };

  // Curveball 10s Interrupt Trigger & Countdown during Freeze Drill active_speaking
  useEffect(() => {
    if (!curveballMode || drillStage !== "active_speaking" || curveballActive) return;
    const trigger = setTimeout(() => {
      setCurveballActive(true);
      setCurveballSecLeft(10);
    }, 8000);
    return () => clearTimeout(trigger);
  }, [curveballMode, drillStage, curveballActive]);

  useEffect(() => {
    if (!curveballActive || drillStage !== "active_speaking") return;
    const timer = setInterval(() => {
      setCurveballSecLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [curveballActive, drillStage]);

  const handleFinishFreezeDrill = async () => {
    stopListening();
    const spoken = latestSpokenRef.current.trim();
    const elapsedTotalSec = timerStartMsRef.current
      ? Math.max(2, (Date.now() - timerStartMsRef.current) / 1000)
      : 10;
    const reaction =
      reactionTimeSec !== null
        ? reactionTimeSec
        : spoken.length > 0
        ? Number(Math.min(elapsedTotalSec, 4.5).toFixed(1))
        : 0;
    const wordsCount = spoken.split(/\s+/).filter(Boolean).length;
    const wpm = spoken ? Math.round((wordsCount / elapsedTotalSec) * 60) : 0;

    setDrillStage("review");
    setShowFormulaBoxes(true);

    if (!currentDrill) return;
    try {
      setSavingDrill(true);
      const res = await submitCalmCoachSession({
        mode: "freeze_drill",
        items: [
          {
            question: currentDrill.question,
            reactionTimeSec: reaction,
            spokenText: spoken,
            wpm
          }
        ]
      });
      if (res?.success && res.session) {
        setDrillReviewResult(res.session.results?.[0] || null);
        setRecentSessions((prev) => [res.session, ...prev.slice(0, 9)]);
      }
    } catch (err) {
      console.error("Failed to analyze freeze drill:", err);
    } finally {
      setSavingDrill(false);
    }
  };

  const handleNextFreezeDrill = () => {
    cleanupAllAudioAndTimers();
    resetTranscript();
    setDrillStage("idle");
    setDrillReviewResult(null);
    setShowStarterCue(false);
    setShowFormulaBoxes(false);
    setReactionTimeSec(null);
    setDrillIdx((prev) => (filteredDrills.length > 0 ? (prev + 1) % filteredDrills.length : 0));
  };

  const handleShuffleDrills = () => {
    cleanupAllAudioAndTimers();
    resetTranscript();
    setDrillStage("idle");
    setDrillReviewResult(null);
    setShowStarterCue(false);
    setShowFormulaBoxes(false);
    setReactionTimeSec(null);
    if (filteredDrills.length > 1) {
      const nextRandom = Math.floor(Math.random() * filteredDrills.length);
      setDrillIdx(nextRandom === drillIdx ? (drillIdx + 1) % filteredDrills.length : nextRandom);
    }
  };

  // =====================================
  // NON-STOP 3-Q SIMULATOR HANDLERS
  // =====================================
  const startSimulatorRound = () => {
    const pool = filteredDrills.length >= 3 ? filteredDrills : drills;
    if (pool.length === 0) return;
    cleanupAllAudioAndTimers();
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    setSimQueue(shuffled);
    setSimIdx(0);
    setSimCapturedItems([]);
    setSimFinalSession(null);
    triggerSimQuestion(shuffled[0]);
  };

  const triggerSimQuestion = (questionObj) => {
    if (!questionObj) return;
    cleanupAllAudioAndTimers();
    resetTranscript();

    const enterRunningStage = () => {
      if (aiSpeakSafetyTimerRef.current) {
        clearTimeout(aiSpeakSafetyTimerRef.current);
        aiSpeakSafetyTimerRef.current = null;
      }
      speechEngine.stop();
      setIsSpeakingAudio(false);
      timerStartMsRef.current = Date.now();
      firstWordTimeRef.current = null;
      setSimStartCountdown(5);
      setSimSecLeft(45);
      setSimStage("running");
      if (micSupported) {
        startListening();
      }
    };

    if (speechEngine.isSupported) {
      setSimStage("ai_speaking");
      setIsSpeakingAudio(true);
      const maxWaitMs = Math.min(8000, Math.max(2500, questionObj.question.length * 75));
      aiSpeakSafetyTimerRef.current = setTimeout(enterRunningStage, maxWaitMs);

      speechEngine.speak(questionObj.question, {
        rate: 0.95,
        onEnd: enterRunningStage,
        onError: enterRunningStage
      });
    } else {
      enterRunningStage();
    }
  };

  const advanceSimulatorQuestion = async () => {
    stopListening();
    const currentQ = simQueue[simIdx];
    const spoken = latestSpokenRef.current.trim();
    const totalElapsed = timerStartMsRef.current
      ? Math.max(2, (Date.now() - timerStartMsRef.current) / 1000)
      : 45;

    const reaction = firstWordTimeRef.current && timerStartMsRef.current
      ? Number(((firstWordTimeRef.current - timerStartMsRef.current) / 1000).toFixed(1))
      : spoken.length > 0
      ? 4.0
      : 0;

    const wordsCount = spoken.split(/\s+/).filter(Boolean).length;
    const activeSpeakSec =
      firstWordTimeRef.current
        ? Math.max(3, (Date.now() - firstWordTimeRef.current) / 1000)
        : totalElapsed;
    const wpm = spoken ? Math.round((wordsCount / activeSpeakSec) * 60) : 0;

    const updatedItems = [
      ...simCapturedItems,
      {
        question: currentQ?.question || "Question",
        reactionTimeSec: reaction,
        spokenText: spoken,
        wpm
      }
    ];
    setSimCapturedItems(updatedItems);

    if (simIdx + 1 < simQueue.length) {
      const nextIndex = simIdx + 1;
      setSimIdx(nextIndex);
      triggerSimQuestion(simQueue[nextIndex]);
    } else {
      // Submit full simulator round to backend
      setSimStage("evaluating");
      try {
        const res = await submitCalmCoachSession({
          mode: "simulator",
          items: updatedItems
        });
        if (res?.success && res.session) {
          setSimFinalSession(res.session);
          setRecentSessions((prev) => [res.session, ...prev.slice(0, 9)]);
        }
      } catch (err) {
        console.error("Failed to save simulator session:", err);
        setErrorMsg("Could not evaluate simulator session.");
      } finally {
        setSimStage("report");
      }
    }
  };

  // Compute progress metrics
  const bestCalmScore =
    recentSessions.length > 0
      ? Math.max(...recentSessions.map((s) => s.calmnessScore || 0))
      : 0;

  const avgReaction =
    recentSessions.length > 0
      ? (
          recentSessions.reduce((acc, s) => acc + (s.avgReactionTimeSec || 0), 0) /
          recentSessions.length
        ).toFixed(1)
      : "—";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08090C] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-zinc-400">Loading Calm Interview Coach...</p>
        </div>
      </div>
    );
  }

  const currentBreathPhase = BREATH_PHASES[breathPhaseIdx];

  return (
    <div className="min-h-screen bg-[#08090C] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <PageHeader
        breadcrumb="STUDYFLOW // CALM INTERVIEW COACH"
        title="Calm Interview Coach (Anti-Panic Studio)"
        description="Stop freezing or going blank in interviews. Train your 5-second start reflex, use 3-step answer formulas, master rescue phrases, and calm your mind before real calls."
        badge="Anti-Panic Training"
        actions={
          <Button
            variant={focusMode ? "indigo" : "outline"}
            size="sm"
            icon={focusMode ? Minimize2 : Maximize2}
            onClick={() => setFocusMode((prev) => !prev)}
          >
            {focusMode ? "Exit Zen Focus" : "Zen Focus Mode"}
          </Button>
        }
      />

      {!focusMode && <InterviewJourneyBar activeStep="calm" />}

      {/* Metrics Strip */}
      {!focusMode && (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        <MetricCard
          label="Peak Calmness Score"
          value={`${bestCalmScore}%`}
          subtext="Confidence Benchmark"
          icon={Shield}
        />
        <MetricCard
          label="Avg Start Reaction"
          value={avgReaction === "—" ? "—" : `${avgReaction}s`}
          subtext="Goal: Under 5.0 sec"
          icon={Zap}
        />
        <MetricCard
          label="Completed Drills"
          value={recentSessions.length}
          subtext="Pressure Sessions"
          icon={CheckCircle2}
          className="col-span-2 sm:col-span-1"
        />
      </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg("")} className="text-rose-400 hover:text-white ml-4">
            ✕
          </button>
        </div>
      )}

      {(!micSupported || micError) && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>
            {micError ||
              "Speech recognition is unavailable in this browser. Don't worry — you can still type your response directly inside the box to test your 5-second reaction speed!"}
          </span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="overflow-x-auto pb-1">
        <SegmentedTabs tabs={COACH_TABS} activeTab={activeTab} onChange={handleTabChange} />
      </div>

      {/* =====================================================================
          TAB 1: 2-MINUTE PRE-INTERVIEW CALM WARM-UP
         ===================================================================== */}
      {activeTab === "warmup" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Guided 4-4-4 Box Breathing */}
          <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wind size={16} className="text-emerald-400" />
                  <span>60-Sec Box Breathing (Calm Your Nerves)</span>
                </CardTitle>
              <CardDescription>
                Do 1 minute of 4-4-4 breathing right before joining your interview call to stop heart-racing panic.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-6 space-y-6 overflow-hidden">
              <div
                className={`w-44 h-44 rounded-full border-4 flex flex-col items-center justify-center text-center p-4 transition-transform duration-1000 ${
                  breathingActive
                    ? currentBreathPhase.scale
                    : "scale-100 border-white/[0.15] bg-[#08090C] text-zinc-300"
                }`}
              >
                <span className="text-3xl font-bold font-mono">
                  {breathingActive ? `${breathPhaseTick}s` : "4-4-4"}
                </span>
                <span className="text-xs font-semibold mt-1">
                  {breathingActive ? currentBreathPhase.label : "Ready to Calm Down"}
                </span>
                {breathingActive && (
                  <span className="text-[11px] opacity-80 mt-0.5">
                    {currentBreathPhase.subtext}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant={breathingActive ? "secondary" : "success"}
                  size="sm"
                  icon={breathingActive ? RotateCcw : Play}
                  onClick={() => {
                    if (breathingActive) {
                      setBreathingActive(false);
                    } else {
                      setBreathTotalSec(64);
                      setBreathPhaseIdx(0);
                      setBreathPhaseTick(4);
                      setBreathingActive(true);
                    }
                  }}
                >
                  {breathingActive
                    ? `Stop (${breathTotalSec}s left)`
                    : "Start 1-Min Calm Breathing"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Voice Warm-Up Intro */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle>Voice Warm-Up (Clear Your Throat & Flow)</CardTitle>
                <CardDescription>
                  Read your intro aloud once before the call so your voice sounds steady from the first "Hello".
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={isSpeakingAudio ? VolumeX : Volume2}
                onClick={() => handlePlayAudio(selfIntroWarmup)}
              >
                {isSpeakingAudio ? "Stop" : "Listen"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-[#08090C] border border-white/[0.08] text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                {selfIntroWarmup}
              </div>

              <div className="p-3 rounded-lg bg-indigo-500/[0.06] border border-indigo-500/20 text-xs text-indigo-200 space-y-1">
                <p className="font-semibold">Pre-Interview Golden Rule:</p>
                <p>
                  Interviewers don't expect fancy or perfect textbook English — they look for calm clarity and real project understanding. Speak slowly and breathe!
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          TAB 2: 5-SECOND ANTI-FREEZE START DRILL + 3-STEP FORMULA
         ===================================================================== */}
      {activeTab === "freeze" && currentDrill && (
        <div className="space-y-4">
          {/* Category Filter Pills */}
          {drillCategories.length > 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {drillCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    cleanupAllAudioAndTimers();
                    resetTranscript();
                    setSelectedDrillCategory(cat);
                    setDrillIdx(0);
                    setDrillStage("idle");
                    setDrillReviewResult(null);
                    setShowStarterCue(false);
                    setShowFormulaBoxes(false);
                    setReactionTimeSec(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono whitespace-nowrap border transition-colors ${
                    selectedDrillCategory === cat
                      ? "bg-zinc-100 text-zinc-950 font-semibold border-zinc-100"
                      : "bg-[#0E1015] text-zinc-400 border-white/[0.08] hover:text-zinc-200"
                  }`}
                >
                  {cat === "all" ? `All (${drills.length})` : cat}
                </button>
              ))}
            </div>
          )}

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent" size="sm">
                    {currentDrill.category}
                  </Badge>
                  <span className="text-[11px] font-mono text-zinc-400">
                    Question {drillIdx + 1} of {filteredDrills.length}
                  </span>
                  {reactionTimeSec !== null && (
                    <Badge
                      variant={reactionTimeSec <= 5 ? "success" : "warning"}
                      size="sm"
                    >
                      Started in {reactionTimeSec}s
                    </Badge>
                  )}
                </div>
                <CardTitle className="mt-2 text-base sm:text-xl text-white">
                  {currentDrill.question}
                </CardTitle>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant={curveballMode ? "warning" : "outline"}
                  size="sm"
                  icon={Zap}
                  onClick={() => setCurveballMode((prev) => !prev)}
                  title="Simulate HR interrupting mid-answer with a 10s wrap-up"
                >
                  {curveballMode ? "Curveball: ON" : "Curveball: OFF"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Shuffle}
                  onClick={handleShuffleDrills}
                  title="Pick a random question"
                >
                  Shuffle
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFormulaBoxes((prev) => !prev)}
                >
                  {showFormulaBoxes ? "Hide 3-Step Formula" : "Show 3-Step Formula"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={ArrowRight}
                  onClick={handleNextFreezeDrill}
                >
                  Next Q
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Stage Banner */}
              {drillStage === "idle" && (
                <div className="p-5 rounded-xl bg-[#08090C] border border-white/[0.08] text-center space-y-3">
                  <p className="text-xs sm:text-sm text-zinc-300">
                    Click <strong>Start 5-Sec Drill</strong>. StudyFlow will ask this question aloud — start speaking your first words within <strong>5 seconds</strong>!
                  </p>
                  <Button
                    variant="indigo"
                    icon={Play}
                    onClick={handleStartFreezeDrill}
                  >
                    Start 5-Sec Anti-Freeze Drill
                  </Button>
                </div>
              )}

              {drillStage === "ai_speaking" && (
                <div className="p-5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Volume2 className="text-indigo-400 animate-pulse" size={20} />
                    <span className="text-sm font-medium text-indigo-200">
                      Interviewer is asking the question... listen carefully!
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={beginDrillCountdownAndMic}
                  >
                    Skip Audio & Start Timer Now
                  </Button>
                </div>
              )}

              {(drillStage === "countdown_5s" || drillStage === "active_speaking") && (
                <div className="space-y-3">
                  {/* Live Reaction Bar */}
                  <div
                    className={`p-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
                      drillStage === "countdown_5s"
                        ? "bg-amber-500/10 border-amber-500/40"
                        : "bg-emerald-500/10 border-emerald-500/30"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Mic
                        size={18}
                        className={isListening ? "text-rose-400 animate-pulse" : "text-zinc-400"}
                      />
                      {drillStage === "countdown_5s" ? (
                        <span className="text-sm font-bold text-amber-300">
                          Speak your first sentence now! {countdown5}s remaining...
                        </span>
                      ) : reactionTimeSec ? (
                        <span className="text-sm font-semibold text-emerald-300">
                          Great! You started speaking in {reactionTimeSec}s — keep going!
                        </span>
                      ) : (
                        <span className="text-sm font-semibold text-amber-200">
                          Keep going! Use the Starter Line below to unlock your answer.
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!showStarterCue && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowStarterCue(true)}
                        >
                          I'm Blank! Help Starter
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        size="sm"
                        icon={MicOff}
                        onClick={handleFinishFreezeDrill}
                      >
                        Finish & Check
                      </Button>
                    </div>
                  </div>

                  {/* Lifeline Starter Hint (appears after ~3.5s silence or manual click) */}
                  {curveballActive && (
                    <div className="p-3.5 rounded-lg bg-rose-500/15 border border-rose-500/40 flex flex-wrap items-center justify-between gap-2 animate-pulse">
                      <span className="text-xs sm:text-sm font-bold text-rose-200">
                        ⚡ HR Curveball Interrupt: &ldquo;Summarize your main point in {curveballSecLeft} seconds!&rdquo;
                      </span>
                      <Badge variant="danger" size="sm">
                        {curveballSecLeft}s Wrap-up
                      </Badge>
                    </div>
                  )}

                  {showStarterCue && (
                    <div className="p-3.5 rounded-lg bg-amber-500/[0.06] border border-amber-500/30 space-y-1.5">
                      <div className="text-[11px] font-mono uppercase text-amber-400 font-bold">
                        🛟 LIFELINE STARTER CUE (Begin right from here!)
                      </div>
                      <p className="text-sm font-semibold text-white">
                        {currentDrill.starterPhrase}
                      </p>
                      <p className="text-xs text-amber-200/90">
                        💡 Quick Hint: {currentDrill.quickHint}
                      </p>
                    </div>
                  )}

                  {/* Live Transcript Box (also supports typing if mic unavailable) */}
                  <textarea
                    rows={4}
                    value={liveSpokenText}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder={
                      isListening
                        ? "Listening... speak naturally in simple English (or use a Rescue Phrase if you need a moment)."
                        : "Type your answer quickly here to measure reaction time & polish your English..."
                    }
                    className="w-full bg-[#08090C] border border-white/[0.1] rounded-lg p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Post-Drill Evaluation */}
              {drillStage === "review" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-[#08090C] border border-indigo-500/30 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono uppercase text-indigo-400 font-bold">
                        Instant Anti-Panic Feedback
                      </span>
                      {reactionTimeSec !== null && (
                        <Badge variant={reactionTimeSec <= 5 ? "success" : "warning"} size="sm">
                          First Word Speed: {reactionTimeSec}s
                        </Badge>
                      )}
                    </div>

                    {savingDrill ? (
                      <p className="text-xs text-zinc-400">Polishing your spoken English...</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3 rounded-lg bg-[#11131C] border border-white/[0.06] space-y-1">
                          <span className="text-[11px] font-mono text-zinc-400 uppercase">
                            You Said
                          </span>
                          <p className="text-xs sm:text-sm text-zinc-200">
                            {drillReviewResult?.spokenText || liveSpokenText || "(Silent)"}
                          </p>
                        </div>

                        <div className="p-3 rounded-lg bg-emerald-500/[0.05] border border-emerald-500/30 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-emerald-400 uppercase font-semibold">
                              Easier & Cleaner English
                            </span>
                            {drillReviewResult?.easyPolishedText && (
                              <button
                                onClick={() => handlePlayAudio(drillReviewResult.easyPolishedText)}
                                className="text-xs text-emerald-300 hover:text-white flex items-center gap-1"
                              >
                                <Volume2 size={12} /> Listen
                              </button>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-white">
                            {drillReviewResult?.easyPolishedText || currentDrill.easyEnglishAnswer}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button variant="secondary" size="sm" icon={RotateCcw} onClick={handleStartFreezeDrill}>
                        Retry This Question
                      </Button>
                      <Button variant="indigo" size="sm" icon={ArrowRight} onClick={handleNextFreezeDrill}>
                        Next Question
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3-Step Answer Formula Cards */}
              {showFormulaBoxes && (
                <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono uppercase text-zinc-300 flex items-center gap-1.5">
                      <Layers size={13} className="text-indigo-400" />
                      <span>3-Step Anti-Blank Formula (Remember Only These 3 Parts)</span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Volume2}
                      onClick={() => handlePlayAudio(currentDrill.easyEnglishAnswer)}
                    >
                      Listen Model Answer
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-lg bg-[#08090C] border border-blue-500/25 space-y-1">
                      <span className="text-[11px] font-mono font-bold text-blue-400">
                        STEP 1: 1-LINE MEANING
                      </span>
                      <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                        {currentDrill.step1Meaning}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#08090C] border border-emerald-500/25 space-y-1">
                      <span className="text-[11px] font-mono font-bold text-emerald-400">
                        STEP 2: EXAMPLE / PROJECT
                      </span>
                      <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                        {currentDrill.step2Example}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#08090C] border border-purple-500/25 space-y-1">
                      <span className="text-[11px] font-mono font-bold text-purple-400">
                        STEP 3: WHY / BENEFIT
                      </span>
                      <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                        {currentDrill.step3Benefit}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          TAB 3: NON-STOP 3-QUESTION PRESSURE SIMULATOR
         ===================================================================== */}
      {activeTab === "simulator" && (
        <div className="space-y-4">
          {simStage === "intro" && (
            <Card>
              <CardContent className="py-10 text-center max-w-xl mx-auto space-y-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mx-auto">
                  <Timer size={24} />
                </div>
                <h2 className="text-xl font-bold text-white">
                  Non-Stop 3-Question Pressure Simulator
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Real interviews don't have a pause or retry button. You will face <strong>3 random questions</strong> back-to-back (45 seconds each). Even if you stumble, keep speaking or use a Panic Rescue Phrase — at the end you get a full Calmness Scorecard & polished English!
                </p>
                <Button variant="indigo" icon={Play} onClick={startSimulatorRound}>
                  Start 3-Question Round Now
                </Button>
              </CardContent>
            </Card>
          )}

          {(simStage === "ai_speaking" || simStage === "running") && simQueue[simIdx] && (
            <Card className="border-indigo-500/40">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="accent" size="sm">
                    Question {simIdx + 1} of {simQueue.length}
                  </Badge>
                  <Badge variant="neutral" size="sm">
                    {simQueue[simIdx].category}
                  </Badge>
                </div>

                <Badge variant={simSecLeft <= 10 ? "danger" : "warning"} size="sm">
                  {simStage === "ai_speaking" ? "Listening..." : `${simSecLeft}s Left`}
                </Badge>
              </CardHeader>

              <CardContent className="space-y-4">
                <ProgressBar value={((45 - simSecLeft) / 45) * 100} />

                <h2 className="text-lg sm:text-xl font-bold text-white">
                  {simQueue[simIdx].question}
                </h2>

                {simStage === "ai_speaking" ? (
                  <div className="p-4 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-xs sm:text-sm text-indigo-200 flex items-center gap-2">
                      <Volume2 size={16} className="animate-pulse" /> Interviewer asking question...
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (aiSpeakSafetyTimerRef.current) clearTimeout(aiSpeakSafetyTimerRef.current);
                        speechEngine.stop();
                        setIsSpeakingAudio(false);
                        timerStartMsRef.current = Date.now();
                        firstWordTimeRef.current = null;
                        setSimStartCountdown(5);
                        setSimSecLeft(45);
                        setSimStage("running");
                        if (micSupported) startListening();
                      }}
                    >
                      Answer Now
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {simStartCountdown > 0 && !firstWordTimeRef.current && (
                      <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
                        Start speaking within {simStartCountdown}s — Starter cue: {simQueue[simIdx].starterPhrase}
                      </div>
                    )}

                    <textarea
                      rows={4}
                      value={liveSpokenText}
                      onChange={(e) => setTranscript(e.target.value)}
                      placeholder="Speaking live... keep going smoothly until the next question!"
                      className="w-full bg-[#08090C] border border-white/[0.1] rounded-lg p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-zinc-500 font-mono flex items-center gap-1.5">
                        <Mic size={13} className={isListening ? "text-rose-400 animate-pulse" : ""} />
                        {isListening ? "Mic Active" : "Typing / Mic Standby"}
                      </span>
                      <Button variant="indigo" size="sm" icon={ArrowRight} onClick={advanceSimulatorQuestion}>
                        {simIdx + 1 < simQueue.length ? "Submit & Next Question" : "Finish & Get Scorecard"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {simStage === "evaluating" && (
            <Card>
              <CardContent className="py-12 text-center space-y-3">
                <div className="w-7 h-7 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm text-zinc-300">
                  Calculating Calmness Score & polishing your answers...
                </p>
              </CardContent>
            </Card>
          )}

          {simStage === "report" && simFinalSession && (
            <div className="space-y-4">
              <Card className="border-emerald-500/30">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <ReadinessRing score={simFinalSession.calmnessScore} size={62} />
                    <div className="min-w-0">
                      <Badge variant="success" size="sm">
                        Simulation Complete
                      </Badge>
                      <CardTitle className="mt-1.5 text-lg sm:text-xl">
                        Calmness Score: {simFinalSession.calmnessScore}% • Avg Start:{" "}
                        {simFinalSession.avgReactionTimeSec}s
                      </CardTitle>
                    </div>
                  </div>
                  <Button variant="indigo" size="sm" icon={RotateCcw} onClick={startSimulatorRound}>
                    Run Another 3-Q Round
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(simFinalSession.results || []).map((item, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-white">
                          Q{i + 1}: {item.question}
                        </h4>
                        <Badge
                          variant={item.startedWithin5Sec ? "success" : "warning"}
                          size="sm"
                        >
                          Start: {item.reactionTimeSec}s • {item.wpm} WPM
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                        <div className="p-2.5 rounded bg-[#12151E] text-zinc-400">
                          <span className="text-[10px] font-mono uppercase block text-zinc-500 mb-1">
                            You Said
                          </span>
                          {item.spokenText}
                        </div>
                        <div className="p-2.5 rounded bg-emerald-500/[0.06] border border-emerald-500/20 text-zinc-100">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-mono uppercase text-emerald-400">
                              Easy Polished Version
                            </span>
                            <button
                              onClick={() => handlePlayAudio(item.easyPolishedText)}
                              className="text-[11px] text-emerald-300 hover:text-white flex items-center gap-1"
                            >
                              <Volume2 size={11} /> Listen
                            </button>
                          </div>
                          {item.easyPolishedText}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 4: PANIC RESCUE PHRASES
         ===================================================================== */}
      {activeTab === "rescue" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rescuePhrases.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                <Badge variant="accent" size="sm">
                  {item.situation}
                </Badge>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Volume2}
                    onClick={() => handlePlayAudio(item.phrase)}
                    title="Listen pronunciation"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={copiedId === item.id ? Check : Copy}
                    onClick={() => handleCopy(item.id, item.phrase)}
                    title="Copy phrase"
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm sm:text-base font-semibold text-white leading-snug">
                  "{item.phrase}"
                </p>
                <p className="text-xs text-amber-300/90 bg-amber-500/[0.04] border border-amber-500/20 p-2.5 rounded-md">
                  💡 {item.tip}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {/* Recent Pressure Sessions & Trend */}
      {!focusMode && recentSessions.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-sm font-semibold">
                Recent Pressure Sessions &amp; Reaction Trend ({recentSessions.length})
              </CardTitle>
              <CardDescription>
                Track your calmness score and sub-5-second start speed across drills.
              </CardDescription>
            </div>
            <Badge variant="neutral" size="sm">History</Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {recentSessions.slice(0, 6).map((sess, idx) => (
              <div
                key={sess._id || idx}
                className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Badge variant={sess.mode === "simulator" ? "accent" : "neutral"} size="sm">
                      {sess.mode === "simulator" ? "3-Q Sim" : "5s Drill"}
                    </Badge>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {sess.createdAt ? new Date(sess.createdAt).toLocaleDateString() : "Recent"}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-zinc-300">
                    Start: <strong>{sess.avgReactionTimeSec || 0}s</strong>
                  </div>
                </div>
                <ReadinessRing score={sess.calmnessScore || 0} size={46} strokeWidth={4} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CalmInterviewPage;
