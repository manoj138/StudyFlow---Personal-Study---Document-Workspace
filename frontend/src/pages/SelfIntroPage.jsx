import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  UploadCloud,
  Sparkles,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Copy,
  Check,
  Edit3,
  Save,
  Trash2,
  Briefcase,
  Target,
  Brain,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Send,
  Layers,
  Clock,
  ArrowRight,
  Gauge,
  Play,
  Pause,
  RotateCcw,
  Link2,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import {
  generateSelfIntroFromResume,
  generateSelfIntroFromResumeDoc,
  getSavedSelfIntros,
  getSelfIntroById,
  updateSelfIntro,
  matchResumeJobDescription,
  logSelfIntroPractice,
  exportResumeQuestionsToHub,
  deleteSelfIntro
} from "../services/resumeIntroService";
import { getResumes } from "../services/resumeBuilderService";
import speechEngine from "../utils/speechSynthesis";
import { useSpeechRecognition } from "../utils/speechRecognition";
import { analyzeSpokenFluency } from "../utils/fluencyCoach";
import { updateApplyVault, getApplyKitData } from "../services/applyKitService";
import { useToast } from "../context/ToastContext";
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
  ProgressBar,
  EmptyState,
  ReadinessRing,
  ConfirmModal,
  Modal
} from "../components/ui";

const MAIN_TABS = [
  { id: "intro", label: "Self-Intro", icon: Sparkles },
  { id: "pitches", label: "Project Pitches", icon: Layers },
  { id: "questions", label: "Cross & HR Q&A", icon: Brain },
  { id: "jdmatch", label: "JD Match", icon: Target },
  { id: "ats", label: "ATS Audit", icon: CheckCircle2 },
  { id: "outreach", label: "Outreach", icon: Mail }
];

const SCRIPT_OPTIONS = [
  { id: "short30s", label: "30s Quick", hint: "Phone / HR Screening" },
  { id: "standard60s", label: "60s Standard", hint: "Tell me about yourself" },
  { id: "detailed2m", label: "2m Detailed", hint: "Full Tech + Projects" },
  { id: "cueCards", label: "Cue Cards", hint: "Bullet Teleprompter" }
];

export const SelfIntroPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  // Saved profiles & active kit
  const [intros, setIntros] = useState([]);
  const [activeIntro, setActiveIntro] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [activeTab, setActiveTab] = useState("intro");
  const [builderResumes, setBuilderResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [syncingResume, setSyncingResume] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Upload form & modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [targetRole, setTargetRole] = useState("MERN Stack Developer");
  const [experienceLevel, setExperienceLevel] = useState("junior");
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  // Self-Intro view/edit state
  const [scriptMode, setScriptMode] = useState("standard60s");
  const [isEditingScript, setIsEditingScript] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [showMarathiTips, setShowMarathiTips] = useState(false);

  // TTS Audio playback
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.92);

  // Mic Fluency Coach & Practice History
  const [spokenText, setSpokenText] = useState("");
  const [fluencyReport, setFluencyReport] = useState(null);
  const [practiceHistory, setPracticeHistory] = useState([]);
  const recordStartRef = useRef(null);

  // Teleprompter State
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);
  const [teleprompterPlaying, setTeleprompterPlaying] = useState(false);
  const [teleprompterSpeed, setTeleprompterSpeed] = useState("normal"); // slow | normal | brisk
  const [teleprompterSecondsLeft, setTeleprompterSecondsLeft] = useState(60);
  const teleprompterBoxRef = useRef(null);
  const [syncingVault, setSyncingVault] = useState(false);

  // JD Match state
  const [jdTitle, setJdTitle] = useState("");
  const [jdText, setJdText] = useState("");
  const [matchingJd, setMatchingJd] = useState(false);

  // Export Q&A state
  const [exportingHub, setExportingHub] = useState(false);
  const [revealedQuestions, setRevealedQuestions] = useState({});

  const {
    isListening,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition({
    onResultChange: (text) => setSpokenText(text)
  });

  useEffect(() => {
    loadAllIntros();
    getResumes()
      .then((res) => {
        if (res?.success && Array.isArray(res.resumes)) {
          setBuilderResumes(res.resumes);
          if (res.resumes[0]?._id) setSelectedResumeId(res.resumes[0]._id);
        }
      })
      .catch(() => {});
    return () => {
      speechEngine.stop();
    };
  }, []);

  // Load practice history from activeIntro (MongoDB) with localStorage fallback
  useEffect(() => {
    if (!activeIntro?._id) {
      setPracticeHistory([]);
      return;
    }
    if (Array.isArray(activeIntro.practiceHistory) && activeIntro.practiceHistory.length > 0) {
      setPracticeHistory(activeIntro.practiceHistory);
      return;
    }
    try {
      const raw = localStorage.getItem(`studyflow_intro_practice_${activeIntro._id}`);
      setPracticeHistory(raw ? JSON.parse(raw) : []);
    } catch {
      setPracticeHistory([]);
    }
  }, [activeIntro?._id, activeIntro?.practiceHistory]);

  // Reset teleprompter timer when switching script mode
  useEffect(() => {
    const targetSec = scriptMode === "short30s" ? 30 : scriptMode === "detailed2m" ? 120 : 60;
    setTeleprompterSecondsLeft(targetSec);
    setTeleprompterPlaying(false);
    if (teleprompterBoxRef.current) {
      teleprompterBoxRef.current.scrollTop = 0;
    }
  }, [scriptMode, activeIntro?._id]);

  // Teleprompter auto-scroll & countdown interval
  useEffect(() => {
    if (!teleprompterOpen || !teleprompterPlaying) return;
    const pxPerTick = teleprompterSpeed === "slow" ? 1 : teleprompterSpeed === "brisk" ? 2.5 : 1.6;
    const scrollInterval = setInterval(() => {
      if (teleprompterBoxRef.current) {
        teleprompterBoxRef.current.scrollTop += pxPerTick;
      }
    }, 60);
    const secInterval = setInterval(() => {
      setTeleprompterSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => {
      clearInterval(scrollInterval);
      clearInterval(secInterval);
    };
  }, [teleprompterOpen, teleprompterPlaying, teleprompterSpeed]);

  const savePracticeAttempt = async (report) => {
    if (!activeIntro?._id || !report) return;
    const entry = {
      id: Date.now(),
      scriptMode,
      mode: scriptMode,
      wpm: report.wpm,
      fillerCount: report.fillerCount,
      coveragePercent: report.coveragePercent,
      fluencyScore: report.coveragePercent,
      wordCount: report.wordCount,
      createdAt: new Date().toISOString(),
      date: new Date().toISOString()
    };
    const next = [entry, ...practiceHistory].slice(0, 12);
    setPracticeHistory(next);
    try {
      const res = await logSelfIntroPractice(activeIntro._id, {
        mode: scriptMode,
        wpm: report.wpm,
        fluencyScore: report.coveragePercent,
        fillerCount: report.fillerCount,
        durationSec: report.durationSec || 0
      });
      if (res?.success && Array.isArray(res.practiceHistory)) {
        setPracticeHistory(res.practiceHistory);
      }
    } catch {
      try {
        localStorage.setItem(`studyflow_intro_practice_${activeIntro._id}`, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
    }
  };

  const handleSyncFromResumeBuilder = async () => {
    if (!selectedResumeId) {
      toast.warning("Select a resume from ATS Resume Builder first.");
      return;
    }
    setErrorMsg("");
    try {
      setSyncingResume(true);
      const res = await generateSelfIntroFromResumeDoc({
        resumeId: selectedResumeId,
        targetRole: targetRole.trim() || "Full Stack Developer",
        experienceLevel
      });
      if (res?.success && res.selfIntro) {
        setIntros((prev) => [res.selfIntro, ...prev]);
        setActiveIntro(res.selfIntro);
        setActiveTab("intro");
        setScriptMode("standard60s");
        setUploadModalOpen(false);
        toast.success("Synced from ATS Resume Builder! Self-Intro kit ready.");
      }
    } catch (err) {
      const msg = err.response?.data?.error || "Could not sync from ATS Resume Builder.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSyncingResume(false);
    }
  };

  const handleSyncToApplyVault = async () => {
    if (!activeIntro) return;
    try {
      setSyncingVault(true);
      const existing = await getApplyKitData().catch(() => null);
      const prevVault = existing?.vault || {};
      const ep = activeIntro.extractedProfile || {};
      await updateApplyVault({
        ...prevVault,
        fullName: ep.name || prevVault.fullName || "",
        location: ep.location || prevVault.location || "",
        degree: ep.education || prevVault.degree || "",
        skillsSummary: Array.isArray(ep.skills) && ep.skills.length > 0 ? ep.skills.join(", ") : prevVault.skillsSummary || "",
        projectHighlight: Array.isArray(ep.projects) && ep.projects.length > 0 ? ep.projects.join(" • ") : prevVault.projectHighlight || "",
        experienceSummary: activeIntro.targetRole || prevVault.experienceSummary || ""
      });
      flashStatus("Synced resume profile & skills to Job Apply Kit Vault!");
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not sync to Apply Kit Vault.");
    } finally {
      setSyncingVault(false);
    }
  };

  const flashStatus = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const loadAllIntros = async () => {
    try {
      setLoadingList(true);
      const res = await getSavedSelfIntros();
      if (res?.success) {
        const list = res.intros || [];
        setIntros(list);
        if (list.length > 0 && !activeIntro) {
          setActiveIntro(list[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load self intros:", err);
    } finally {
      setLoadingList(false);
    }
  };

  const handleSelectIntro = async (introItem) => {
    speechEngine.stop();
    setIsSpeaking(false);
    setIsEditingScript(false);
    setFluencyReport(null);
    setSpokenText("");
    resetTranscript();

    try {
      const res = await getSelfIntroById(introItem._id);
      if (res?.success && res.selfIntro) {
        setActiveIntro(res.selfIntro);
      } else {
        setActiveIntro(introItem);
      }
    } catch {
      setActiveIntro(introItem);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!selectedFile) {
      setErrorMsg("Please select your Resume PDF or DOCX file first.");
      return;
    }

    try {
      setGenerating(true);
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("targetRole", targetRole.trim() || "Full Stack Developer");
      formData.append("experienceLevel", experienceLevel);

      const res = await generateSelfIntroFromResume(formData);
      if (res?.success && res.selfIntro) {
        setIntros((prev) => [res.selfIntro, ...prev]);
        setActiveIntro(res.selfIntro);
        setSelectedFile(null);
        setActiveTab("intro");
        setScriptMode("standard60s");
        setUploadModalOpen(false);
        flashStatus("Resume analyzed! Your easy English Self-Intro kit is ready.");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error || "Failed to process Resume PDF. Please try another file."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteIntro = (e, item) => {
    e.stopPropagation();
    setDeleteTarget(item);
  };

  const confirmDeleteIntro = async () => {
    if (!deleteTarget?._id) return;
    try {
      setDeleting(true);
      await deleteSelfIntro(deleteTarget._id);
      const remaining = intros.filter((item) => item._id !== deleteTarget._id);
      setIntros(remaining);
      if (activeIntro?._id === deleteTarget._id) {
        setActiveIntro(remaining[0] || null);
      }
      toast.success("Deleted Resume Self-Intro kit.");
      setDeleteTarget(null);
    } catch (err) {
      const msg = err.response?.data?.error || "Could not delete intro.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = (key, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const handleSpeakText = (text) => {
    if (isSpeaking) {
      speechEngine.stop();
      setIsSpeaking(false);
      return;
    }
    if (!text) return;
    setIsSpeaking(true);
    speechEngine.speak(text, {
      rate: speechRate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false)
    });
  };

  const startEditCurrentScript = () => {
    if (!activeIntro || scriptMode === "cueCards") return;
    setEditedText(activeIntro.scripts?.[scriptMode] || "");
    setIsEditingScript(true);
  };

  const handleSaveEditedScript = async () => {
    if (!activeIntro) return;
    try {
      setSavingEdit(true);
      const res = await updateSelfIntro(activeIntro._id, {
        scripts: { [scriptMode]: editedText }
      });
      if (res?.success && res.selfIntro) {
        setActiveIntro(res.selfIntro);
        setIntros((prev) =>
          prev.map((item) => (item._id === res.selfIntro._id ? res.selfIntro : item))
        );
        setIsEditingScript(false);
        flashStatus("Script saved successfully.");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Failed to save script edits.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleTogglePracticeMic = () => {
    if (isListening) {
      stopListening();
      const elapsedSec = recordStartRef.current
        ? Math.round((Date.now() - recordStartRef.current) / 1000)
        : 15;
      const targetText =
        scriptMode === "cueCards"
          ? activeIntro?.scripts?.standard60s || ""
          : activeIntro?.scripts?.[scriptMode] || "";

      const report = analyzeSpokenFluency({
        spokenText,
        targetScript: targetText,
        durationSeconds: elapsedSec,
        keyPoints: [
          ...(activeIntro?.extractedProfile?.skills?.slice(0, 4) || []),
          ...(activeIntro?.extractedProfile?.projects?.slice(0, 2) || [])
        ]
      });
      setFluencyReport(report);
      savePracticeAttempt(report);
    } else {
      speechEngine.stop();
      setIsSpeaking(false);
      setFluencyReport(null);
      setSpokenText("");
      resetTranscript();
      recordStartRef.current = Date.now();
      startListening();
    }
  };

  const handleAnalyzeCustomTranscript = () => {
    const targetText =
      scriptMode === "cueCards"
        ? activeIntro?.scripts?.standard60s || ""
        : activeIntro?.scripts?.[scriptMode] || "";
    const elapsedSec = recordStartRef.current
      ? Math.max(10, Math.round((Date.now() - recordStartRef.current) / 1000))
      : Math.max(15, Math.round((spokenText.trim().split(/\s+/).length / 130) * 60));

    const report = analyzeSpokenFluency({
      spokenText,
      targetScript: targetText,
      durationSeconds: elapsedSec,
      keyPoints: [
        ...(activeIntro?.extractedProfile?.skills?.slice(0, 4) || []),
        ...(activeIntro?.extractedProfile?.projects?.slice(0, 2) || [])
      ]
    });
    setFluencyReport(report);
    savePracticeAttempt(report);
  };

  const handleRunJdMatch = async (e) => {
    e.preventDefault();
    if (!activeIntro || !jdText.trim()) return;
    setErrorMsg("");

    try {
      setMatchingJd(true);
      const res = await matchResumeJobDescription(activeIntro._id, {
        jobTitle: jdTitle.trim() || activeIntro.targetRole,
        jobDescription: jdText.trim()
      });
      if (res?.success) {
        setActiveIntro((prev) =>
          prev ? { ...prev, jdMatches: res.jdMatches || [res.jdMatch] } : prev
        );
        flashStatus("JD Match & Tailored Self-Intro generated!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Failed to analyze Job Description.");
    } finally {
      setMatchingJd(false);
    }
  };

  const handleExportToHub = async () => {
    if (!activeIntro) return;
    try {
      setExportingHub(true);
      const res = await exportResumeQuestionsToHub(activeIntro._id);
      if (res?.success && res.interviewSetId) {
        navigate(`/interview/${res.interviewSetId}`);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not export questions to Interview Hub.");
    } finally {
      setExportingHub(false);
    }
  };

  const activeScriptText =
    activeIntro && scriptMode !== "cueCards" ? activeIntro.scripts?.[scriptMode] || "" : "";

  const latestJdMatch = activeIntro?.jdMatches?.[0] || null;
  const combinedQaList = activeIntro
    ? [...(activeIntro.crossQuestions || []), ...(activeIntro.hrQuestions || [])]
    : [];

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Resume AI Studio & Self-Intro"
        description="Upload your Resume PDF to get easy, spoken-ready professional English self-introductions, STAR project pitches, cross-questions, ATS audit, and JD match."
        badge="Resume Studio"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="indigo"
              size="sm"
              icon={UploadCloud}
              onClick={() => setUploadModalOpen(true)}
            >
              Upload Resume PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Briefcase}
              onClick={() => navigate("/apply-kit")}
            >
              Job Apply Kit & HR Calls
            </Button>
          </div>
        }
      />

      <InterviewJourneyBar activeStep="intro" />

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg("")} className="text-rose-400 hover:text-white ml-4">
            ✕
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 size={14} />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Compact Full-Width Saved Resume Kits Switcher */}
      {!loadingList && intros.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 shrink-0">
            Saved Kits ({intros.length}):
          </span>
          <div className="flex items-center gap-2">
            {intros.map((item) => {
              const isSelected = activeIntro?._id === item._id;
              return (
                <div
                  key={item._id}
                  onClick={() => handleSelectIntro(item)}
                  className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-colors flex items-center gap-2.5 shrink-0 ${
                    isSelected
                      ? "bg-[#171B26] border-indigo-500/50 text-zinc-100"
                      : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200"
                  }`}
                >
                  <span className="text-xs font-semibold truncate max-w-[180px]">
                    {item.title}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400 hidden sm:inline">
                    • {item.targetRole} • ATS {item.atsAudit?.score || 75}%
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteIntro(e, item)}
                    className="p-0.5 text-zinc-500 hover:text-rose-400 shrink-0 cursor-pointer"
                    title="Delete kit"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Full-Width Studio Workspace */}
      <div className="space-y-5">
        {!activeIntro ? (
            <EmptyState
              icon={FileText}
              title="Upload Your Resume PDF to Begin"
              description="Get an easy-to-speak, professional English Self-Introduction (30s / 60s / 2m), project STAR pitches, cross-questions, ATS audit, and JD match."
              actionLabel="Upload Resume PDF"
              actionIcon={UploadCloud}
              actionVariant="indigo"
              onAction={() => setUploadModalOpen(true)}
            />
          ) : (
            <>
              {/* Profile Snapshot Card */}
              <Card>
                <CardContent className="pt-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-white">
                          {activeIntro.extractedProfile?.name || activeIntro.title}
                        </h2>
                        <Badge variant="accent" size="sm">
                          {activeIntro.targetRole}
                        </Badge>
                        <Badge variant="success" size="sm">
                          ATS Score: {activeIntro.atsAudit?.score || 75}/100
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        {activeIntro.extractedProfile?.education}
                        {activeIntro.extractedProfile?.location
                          ? ` • ${activeIntro.extractedProfile.location}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-col items-start sm:items-end gap-1.5">
                      <span className="text-[11px] font-mono text-zinc-500">
                        {activeIntro.resumeFileName}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Link2}
                          loading={syncingVault}
                          onClick={handleSyncToApplyVault}
                        >
                          Sync to Apply Vault
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={FileText}
                          onClick={() => navigate("/resume-builder")}
                        >
                          Open ATS Builder
                        </Button>
                      </div>
                    </div>
                  </div>

                  {activeIntro.extractedProfile?.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeIntro.extractedProfile.skills.map((skill, idx) => (
                        <Badge key={idx} variant="neutral" size="sm">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Main Feature Tabs */}
              <div className="overflow-x-auto pb-1">
                <SegmentedTabs
                  tabs={MAIN_TABS}
                  activeTab={activeTab}
                  onChange={(t) => {
                    speechEngine.stop();
                    setIsSpeaking(false);
                    setActiveTab(t);
                  }}
                />
              </div>

              {/* TAB 1: SELF-INTRODUCTION & MIC FLUENCY COACH */}
              {activeTab === "intro" && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {SCRIPT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setScriptMode(opt.id);
                              setIsEditingScript(false);
                              speechEngine.stop();
                              setIsSpeaking(false);
                            }}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                              scriptMode === opt.id
                                ? "bg-indigo-600 border-indigo-500 text-white"
                                : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                            }`}
                            title={opt.hint}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant={isListening ? "danger" : "success"}
                          size="sm"
                          icon={isListening ? MicOff : Mic}
                          onClick={handleTogglePracticeMic}
                        >
                          {isListening ? "Stop & Analyze" : "Start Speaking"}
                        </Button>

                        {scriptMode !== "cueCards" && (
                          <>
                            <select
                              value={speechRate}
                              onChange={(e) => setSpeechRate(Number(e.target.value))}
                              className="h-8 bg-[#08090C] border border-white/[0.1] rounded-md px-2 text-[11px] font-mono text-zinc-300"
                              title="Audio speed"
                            >
                              <option value={0.8}>0.8x Slow</option>
                              <option value={0.92}>0.92x Clear</option>
                              <option value={1.0}>1.0x Normal</option>
                            </select>

                            <Button
                              variant="outline"
                              size="sm"
                              icon={isSpeaking ? VolumeX : Volume2}
                              onClick={() => handleSpeakText(activeScriptText)}
                            >
                              {isSpeaking ? "Stop" : "Listen"}
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              icon={copiedKey === scriptMode ? Check : Copy}
                              onClick={() => handleCopy(scriptMode, activeScriptText)}
                            >
                              {copiedKey === scriptMode ? "Copied" : "Copy"}
                            </Button>

                            {!isEditingScript && (
                              <>
                                <Button
                                  variant={teleprompterOpen ? "indigo" : "outline"}
                                  size="sm"
                                  icon={Play}
                                  onClick={() => setTeleprompterOpen((prev) => !prev)}
                                >
                                  {teleprompterOpen ? "Exit Prompter" : "Teleprompter"}
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  icon={Edit3}
                                  onClick={startEditCurrentScript}
                                >
                                  Edit
                                </Button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {scriptMode === "cueCards" ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {(activeIntro.scripts?.cuePoints || []).map((cp, i) => (
                            <div
                              key={i}
                              className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1"
                            >
                              <span className="text-[11px] font-mono font-bold text-indigo-400 uppercase">
                                {cp.step}
                              </span>
                              <p className="text-sm text-zinc-100 font-medium">{cp.cue}</p>
                            </div>
                          ))}
                        </div>
                      ) : isEditingScript ? (
                        <div className="space-y-3">
                          <textarea
                            rows={7}
                            value={editedText}
                            onChange={(e) => setEditedText(e.target.value)}
                            className="w-full bg-[#08090C] border border-indigo-500/40 rounded-lg p-3.5 text-sm text-zinc-100 leading-relaxed focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setIsEditingScript(false)}
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              icon={Save}
                              disabled={savingEdit}
                              onClick={handleSaveEditedScript}
                            >
                              {savingEdit ? "Saving..." : "Save Script"}
                            </Button>
                          </div>
                        </div>
                      ) : teleprompterOpen ? (
                        <div className="rounded-xl bg-[#050608] border border-indigo-500/40 overflow-hidden">
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#0E1015] border-b border-white/[0.08]">
                            <div className="flex items-center gap-2">
                              <Badge variant={teleprompterSecondsLeft <= 5 ? "danger" : "accent"} size="sm">
                                {teleprompterSecondsLeft}s Left
                              </Badge>
                              <select
                                value={teleprompterSpeed}
                                onChange={(e) => setTeleprompterSpeed(e.target.value)}
                                className="h-7 bg-[#08090C] border border-white/[0.1] rounded px-2 text-[11px] font-mono text-zinc-300"
                              >
                                <option value="slow">Slow Pace</option>
                                <option value="normal">Normal Pace</option>
                                <option value="brisk">Brisk Pace</option>
                              </select>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant={teleprompterPlaying ? "warning" : "indigo"}
                                size="sm"
                                icon={teleprompterPlaying ? Pause : Play}
                                onClick={() => setTeleprompterPlaying((p) => !p)}
                              >
                                {teleprompterPlaying ? "Pause" : "Start Scroll"}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={RotateCcw}
                                onClick={() => {
                                  const targetSec = scriptMode === "short30s" ? 30 : scriptMode === "detailed2m" ? 120 : 60;
                                  setTeleprompterSecondsLeft(targetSec);
                                  setTeleprompterPlaying(false);
                                  if (teleprompterBoxRef.current) teleprompterBoxRef.current.scrollTop = 0;
                                }}
                                title="Reset Teleprompter"
                              />
                            </div>
                          </div>
                          <div
                            ref={teleprompterBoxRef}
                            className="h-56 sm:h-64 overflow-y-auto p-5 sm:p-7 text-base sm:text-xl font-medium text-white leading-[1.9] tracking-wide whitespace-pre-wrap"
                          >
                            {activeScriptText}
                            <div className="h-24" />
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-lg bg-[#08090C] border border-white/[0.08] text-sm sm:text-[15px] text-zinc-100 leading-relaxed whitespace-pre-wrap">
                          {activeScriptText}
                        </div>
                      )}

                      {/* Live Mic Status & Quick Result Strip right under the script */}
                      {(isListening || fluencyReport) && (
                        <div className="p-3 rounded-lg bg-[#08090C] border border-emerald-500/30 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                            <span className={isListening ? "text-rose-400 font-semibold flex items-center gap-1.5" : "text-emerald-400 font-semibold"}>
                              {isListening ? "● Recording... speak clearly in English" : "✓ Latest Speaking Score"}
                            </span>
                            {fluencyReport && !isListening && (
                              <span className="text-zinc-300">
                                {fluencyReport.wpm} WPM • {fluencyReport.coveragePercent}% Coverage • {fluencyReport.fillerCount} Fillers
                              </span>
                            )}
                          </div>
                          {spokenText && (
                            <p className="text-xs text-zinc-300 line-clamp-2 italic">
                              &ldquo;{spokenText}&rdquo;
                            </p>
                          )}
                        </div>
                      )}

                      {/* Marathi Summary + Delivery Tips (Collapsed by default, click to expand) */}
                      {activeIntro.scripts?.marathiSummary && (
                        <div className="rounded-lg bg-amber-500/[0.04] border border-amber-500/20">
                          <button
                            type="button"
                            onClick={() => setShowMarathiTips((prev) => !prev)}
                            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                          >
                            <span className="text-xs font-mono uppercase tracking-wider text-amber-400 font-semibold">
                              💡 मराठी सारांश व बोलण्याच्या टिप्स
                            </span>
                            {showMarathiTips ? (
                              <ChevronUp size={16} className="text-amber-400 shrink-0" />
                            ) : (
                              <ChevronDown size={16} className="text-amber-400 shrink-0" />
                            )}
                          </button>

                          {showMarathiTips && (
                            <div className="px-4 pb-4 pt-2 border-t border-amber-500/15 space-y-2">
                              <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                                {activeIntro.scripts.marathiSummary}
                              </p>
                              {activeIntro.scripts?.deliveryTips?.length > 0 && (
                                <ul className="space-y-1 pt-1 text-xs text-zinc-300 list-disc list-inside">
                                  {activeIntro.scripts.deliveryTips.map((tip, idx) => (
                                    <li key={idx}>{tip}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Mic Fluency & Speed Coach */}
                  <Card>
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Gauge size={16} className="text-emerald-400" />
                          <span>Speak & Practice (Fluency & Speed Coach)</span>
                        </CardTitle>
                        <CardDescription>
                          Record yourself speaking your intro to check pace (WPM), filler words, and missed points.
                        </CardDescription>
                      </div>

                      <Button
                        variant={isListening ? "danger" : "success"}
                        size="sm"
                        icon={isListening ? MicOff : Mic}
                        onClick={handleTogglePracticeMic}
                      >
                        {isListening ? "Stop & Analyze" : "Start Speaking"}
                      </Button>
                    </CardHeader>

                    <CardContent className="space-y-3">
                      <textarea
                        rows={3}
                        value={spokenText}
                        onChange={(e) => setSpokenText(e.target.value)}
                        placeholder={
                          isListening
                            ? "Listening... speak clearly in English."
                            : "Click 'Start Speaking' or type your spoken self-introduction here..."
                        }
                        className="w-full bg-[#08090C] border border-white/[0.08] rounded-lg p-3 text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                      />

                      {!isListening && spokenText.trim().length > 0 && !fluencyReport && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleAnalyzeCustomTranscript}
                        >
                          Check Fluency & Coverage
                        </Button>
                      )}

                      {fluencyReport && (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 items-stretch">
                          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-center justify-center">
                            <ReadinessRing score={fluencyReport.coveragePercent} size={58} label="Coverage" />
                          </div>

                          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08]">
                            <div className="text-[11px] font-mono text-zinc-400">PACE (SPEED)</div>
                            <div className="text-lg font-bold text-indigo-400">
                              {fluencyReport.wpm} WPM
                            </div>
                            <div className="text-[11px] text-zinc-400 mt-0.5">
                              {fluencyReport.paceLabel}
                            </div>
                          </div>

                          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08]">
                            <div className="text-[11px] font-mono text-zinc-400">FILLER WORDS</div>
                            <div className="text-lg font-bold text-amber-400">
                              {fluencyReport.fillerCount}
                            </div>
                            <div className="text-[11px] text-zinc-400 mt-0.5">
                              ("um", "uh", "like", "basically")
                            </div>
                          </div>

                          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08]">
                            <div className="text-[11px] font-mono text-zinc-400">MISSED POINTS</div>
                            <div className="text-lg font-bold text-emerald-400">
                              {fluencyReport.missedPoints.length === 0 ? "0 Missed" : `${fluencyReport.missedPoints.length} Left`}
                            </div>
                            {fluencyReport.missedPoints.length > 0 && (
                              <div className="text-[11px] text-rose-300 mt-0.5 truncate" title={fluencyReport.missedPoints.join(", ")}>
                                {fluencyReport.missedPoints.slice(0, 3).join(", ")}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {practiceHistory.length > 0 && (
                        <div className="pt-3 border-t border-white/[0.06] space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-zinc-400">
                            <span>Recent Speaking Attempts ({practiceHistory.length})</span>
                            <span>WPM / Coverage Trend</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {practiceHistory.slice(0, 4).map((att) => {
                              const score = att.fluencyScore ?? att.coveragePercent ?? 0;
                              const modeLabel = att.mode || att.scriptMode || "intro";
                              const stamp = att.date || att.createdAt;
                              return (
                                <div
                                  key={att._id || att.id}
                                  className="p-2.5 rounded-md bg-[#08090C] border border-white/[0.06] flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <span className="font-mono text-[10px] uppercase text-indigo-400 block">
                                      {modeLabel} • {stamp ? new Date(stamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Saved"}
                                    </span>
                                    <span className="text-zinc-300 font-mono text-[11px]">
                                      {att.wpm} WPM • {att.fillerCount} fillers
                                    </span>
                                  </div>
                                  <Badge variant={score >= 75 ? "success" : "warning"} size="sm">
                                    {score}%
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* TAB 2: PROJECT PITCHES (STAR METHOD) */}
              {activeTab === "pitches" && (
                <div className="space-y-4">
                  {(activeIntro.projectPitches || []).map((proj, idx) => (
                    <Card key={idx}>
                      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <CardTitle>{proj.name}</CardTitle>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {(proj.techStack || []).map((tech, tIdx) => (
                              <Badge key={tIdx} variant="neutral" size="sm">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            icon={isSpeaking ? VolumeX : Volume2}
                            onClick={() => handleSpeakText(proj.pitch60s)}
                          >
                            Listen
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            icon={copiedKey === `proj-${idx}` ? Check : Copy}
                            onClick={() => handleCopy(`proj-${idx}`, proj.pitch60s)}
                          >
                            Copy
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap p-3.5 rounded-lg bg-[#08090C] border border-white/[0.06]">
                          {proj.pitch60s}
                        </p>
                        {proj.marathiSummary && (
                          <p className="text-xs text-amber-300/90 bg-amber-500/[0.04] border border-amber-500/20 p-3 rounded-lg">
                            💡 {proj.marathiSummary}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* TAB 3: CROSS-QUESTIONS & HR Q&A */}
              {activeTab === "questions" && (
                <div className="space-y-4">
                  <Card>
                    <CardContent className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-100">
                          {combinedQaList.length} Resume-Specific Technical & HR Questions
                        </h3>
                        <p className="text-xs text-zinc-400">
                          Save these directly to Interview Hub for spaced-repetition flashcard & voice drills.
                        </p>
                      </div>
                      <Button
                        variant="indigo"
                        size="sm"
                        icon={ArrowRight}
                        disabled={exportingHub}
                        onClick={handleExportToHub}
                      >
                        {exportingHub ? "Saving..." : "Save & Practice in Interview Hub"}
                      </Button>
                    </CardContent>
                  </Card>

                  {combinedQaList.map((q, idx) => {
                    const isOpen = !!revealedQuestions[idx];
                    return (
                      <Card key={idx}>
                        <CardContent className="pt-4 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="accent" size="sm">
                                  Q{idx + 1}
                                </Badge>
                                <Badge variant="neutral" size="sm">
                                  {q.category || "Resume"}
                                </Badge>
                              </div>
                              <h4 className="text-sm sm:text-base font-semibold text-zinc-100">
                                {q.question}
                              </h4>
                            </div>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setRevealedQuestions((prev) => ({
                                  ...prev,
                                  [idx]: !prev[idx]
                                }))
                              }
                            >
                              {isOpen ? "Hide Answer" : "Show Answer"}
                            </Button>
                          </div>

                          {isOpen && (
                            <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-mono text-zinc-400 uppercase">
                                  Easy Professional Answer
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={Volume2}
                                  onClick={() => handleSpeakText(q.answer)}
                                >
                                  Listen
                                </Button>
                              </div>
                              <p className="text-sm text-zinc-200 leading-relaxed bg-[#08090C] p-3.5 rounded-lg border border-white/[0.06]">
                                {q.answer}
                              </p>
                              {q.marathiExplanation && (
                                <p className="text-xs text-amber-300/90 bg-amber-500/[0.04] border border-amber-500/20 p-2.5 rounded-lg">
                                  💡 {q.marathiExplanation}
                                </p>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* TAB 4: JOB DESCRIPTION (JD) MATCH & TAILORED INTRO */}
              {activeTab === "jdmatch" && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Briefcase size={16} className="text-indigo-400" />
                        <span>Match Resume Against Any Job Description</span>
                      </CardTitle>
                      <CardDescription>
                        Paste a Job Description to check your match score, missing skills, and get a custom Self-Intro for that company.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleRunJdMatch} className="space-y-3">
                        <input
                          type="text"
                          value={jdTitle}
                          onChange={(e) => setJdTitle(e.target.value)}
                          placeholder="Target Job Title (e.g. Junior MERN Developer at TCS)"
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                        />
                        <textarea
                          rows={5}
                          value={jdText}
                          onChange={(e) => setJdText(e.target.value)}
                          placeholder="Paste full Job Description / Requirements here..."
                          className="w-full bg-[#08090C] border border-white/[0.1] rounded-md p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
                        />
                        <Button
                          type="submit"
                          variant="indigo"
                          size="sm"
                          icon={Target}
                          disabled={matchingJd}
                        >
                          {matchingJd ? "Analyzing Match..." : "Calculate Match & Tailored Intro"}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>

                  {latestJdMatch && (
                    <Card>
                      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <div>
                          <CardTitle>{latestJdMatch.jobTitle}</CardTitle>
                          <CardDescription>JD Compatibility Breakdown</CardDescription>
                        </div>
                        <Badge
                          variant={latestJdMatch.matchScore >= 70 ? "success" : "warning"}
                          size="sm"
                        >
                          {latestJdMatch.matchScore}% Match
                        </Badge>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <ProgressBar value={latestJdMatch.matchScore} />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.06] space-y-2">
                            <span className="text-[11px] font-mono text-emerald-400 uppercase">
                              Matched Skills
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {(latestJdMatch.matchedSkills || []).length > 0 ? (
                                latestJdMatch.matchedSkills.map((s, i) => (
                                  <Badge key={i} variant="success" size="sm">
                                    {s}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-xs text-zinc-500">Core skills aligned</span>
                              )}
                            </div>
                          </div>

                          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.06] space-y-2">
                            <span className="text-[11px] font-mono text-amber-400 uppercase">
                              Skills to Mention / Brush Up
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {(latestJdMatch.missingSkills || []).length > 0 ? (
                                latestJdMatch.missingSkills.map((s, i) => (
                                  <Badge key={i} variant="warning" size="sm">
                                    {s}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-xs text-zinc-500">No major gaps detected!</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-mono uppercase text-indigo-400">
                              Tailored Self-Intro for This Job
                            </span>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                icon={Volume2}
                                onClick={() => handleSpeakText(latestJdMatch.tailoredIntro)}
                              >
                                Listen
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                icon={copiedKey === "jdIntro" ? Check : Copy}
                                onClick={() => handleCopy("jdIntro", latestJdMatch.tailoredIntro)}
                              >
                                Copy
                              </Button>
                            </div>
                          </div>
                          <p className="text-sm text-zinc-100 leading-relaxed p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08]">
                            {latestJdMatch.tailoredIntro}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* TAB 5: ATS RESUME AUDIT */}
              {activeTab === "ats" && (
                <Card>
                  <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle>Resume Health & ATS Audit</CardTitle>
                      <CardDescription>
                        Quick diagnostic of strengths and high-impact improvements for your PDF.
                      </CardDescription>
                    </div>
                    <ReadinessRing score={activeIntro.atsAudit?.score || 75} size={58} label="ATS" />
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <ProgressBar value={activeIntro.atsAudit?.score || 75} />

                    <div className="space-y-2">
                      <h4 className="text-xs font-mono uppercase text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 size={14} />
                        <span>What Looks Strong</span>
                      </h4>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-200 list-disc list-inside bg-[#08090C] p-3.5 rounded-lg border border-white/[0.06]">
                        {(activeIntro.atsAudit?.strengths || []).map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-mono uppercase text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle size={14} />
                        <span>Top Improvements to Boost Shortlisting</span>
                      </h4>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-200 list-disc list-inside bg-[#08090C] p-3.5 rounded-lg border border-white/[0.06]">
                        {(activeIntro.atsAudit?.improvements || []).map((imp, idx) => (
                          <li key={idx}>{imp}</li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* TAB 6: RECRUITER OUTREACH PACK */}
              {activeTab === "outreach" && (
                <div className="space-y-4">
                  {[
                    {
                      key: "headline",
                      title: "LinkedIn / Naukri Headline",
                      text: activeIntro.outreach?.headline
                    },
                    {
                      key: "linkedinAbout",
                      title: "LinkedIn / Naukri Profile Summary (About)",
                      text: activeIntro.outreach?.linkedinAbout
                    },
                    {
                      key: "coldEmail",
                      title: "Recruiter Cold Email",
                      text: activeIntro.outreach?.coldEmail
                    },
                    {
                      key: "referralDm",
                      title: "LinkedIn Referral Message (DM)",
                      text: activeIntro.outreach?.referralDm
                    }
                  ].map((item) => (
                    <Card key={item.key}>
                      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                        <CardTitle className="text-xs font-mono uppercase text-zinc-300 flex items-center gap-2">
                          <Send size={13} className="text-indigo-400" />
                          <span>{item.title}</span>
                        </CardTitle>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={copiedKey === item.key ? Check : Copy}
                          onClick={() => handleCopy(item.key, item.text)}
                        >
                          {copiedKey === item.key ? "Copied" : "Copy"}
                        </Button>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap bg-[#08090C] p-3.5 rounded-lg border border-white/[0.06]">
                          {item.text}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
        )}
      </div>

      {/* On-Demand Upload Resume PDF & ATS Sync Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Upload Resume PDF"
        icon={UploadCloud}
        description="Generates simple, fluent & professional scripts directly from your real resume."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-white/[0.12] hover:border-indigo-500/50 rounded-xl p-5 bg-[#08090C] cursor-pointer transition-colors text-center">
            <FileText size={24} className="text-indigo-400 mb-2" />
            {selectedFile ? (
              <>
                <span className="text-xs font-semibold text-emerald-400 break-all">
                  {selectedFile.name}
                </span>
                <span className="text-[11px] text-zinc-500 mt-1">
                  {(selectedFile.size / 1024).toFixed(1)} KB • Click to replace
                </span>
              </>
            ) : (
              <>
                <span className="text-xs font-medium text-zinc-200">
                  Select Resume (.pdf or .docx)
                </span>
                <span className="text-[11px] text-zinc-500 mt-1">
                  Max 25 MB • Text-based PDF recommended
                </span>
              </>
            )}
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setSelectedFile(f);
                  setErrorMsg("");
                }
              }}
              className="hidden"
            />
          </label>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Target Job Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. MERN Stack Developer"
              className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Experience Level
            </label>
            <div className="grid grid-cols-1 xs:grid-cols-3 gap-1.5">
              {[
                { id: "fresher", label: "Fresher" },
                { id: "junior", label: "Junior (0-2y)" },
                { id: "experienced", label: "2+ Years" }
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setExperienceLevel(lvl.id)}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-medium border transition-colors ${
                    experienceLevel === lvl.id
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            variant="indigo"
            className="w-full"
            icon={Sparkles}
            disabled={generating}
          >
            {generating ? "Analyzing Resume..." : "Generate Self-Intro Kit"}
          </Button>

          {builderResumes.length > 0 && (
            <div className="pt-3 border-t border-white/[0.08] space-y-2">
              <label className="block text-[11px] font-mono uppercase tracking-wider text-amber-400">
                Or Import from ATS Resume Builder
              </label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                {builderResumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title} ({r.targetRole})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Link2}
                loading={syncingResume}
                onClick={handleSyncFromResumeBuilder}
                className="w-full border-amber-500/30 text-amber-300 hover:border-amber-400/50"
              >
                Sync Directly (No PDF Needed)
              </Button>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteIntro}
        loading={deleting}
        title="Delete Self-Intro Kit"
        description={`Delete "${deleteTarget?.title || ""}"? Saved scripts, JD matches, and speaking history will be removed.`}
        confirmLabel="Delete Kit"
      />
    </div>
  );
};

export default SelfIntroPage;
