import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Shuffle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Trophy,
  Brain,
  AlertCircle,
  ListFilter,
  Maximize2,
  Minimize2,
  Edit3,
  Save,
  Terminal,
  Play,
  Timer,
  History
} from "lucide-react";
import {
  getInterviewSetById,
  getDailySprint,
  saveInterviewAttempt,
  evaluateSpokenAnswer,
  reviewQuestion,
  updateSingleQuestion
} from "../services/interviewService";
import speechEngine from "../utils/speechSynthesis";
import { useSpeechRecognition } from "../utils/speechRecognition";
import { computeLiveScore } from "../utils/answerEvaluator";
import { executeJavaScript } from "../utils/codeRunner";
import { useToast } from "../context/ToastContext";
import { VoiceWaveVisualizer } from "../components/interview/VoiceWaveVisualizer";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  Badge,
  Kbd,
  MetricCard,
  CodeSnippet,
  Drawer,
  Modal,
  ReadinessRing
} from "../components/ui";

export const InterviewRoomPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isSprintMode = id === "sprint";
  const sprintFilter = searchParams.get("filter") === "weak" ? "weak" : "due";
  const isMockRound = !isSprintMode && searchParams.get("mode") === "mock";

  // Interview Set Data
  const [interviewSet, setInterviewSet] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Self-study active recall states
  const [showIdealAnswer, setShowIdealAnswer] = useState(false);
  const [enableVoiceMode, setEnableVoiceMode] = useState(isMockRound);

  // Timed Mock Mode (90s per question)
  const [mockSecondsLeft, setMockSecondsLeft] = useState(90);
  const autoAdvanceRef = useRef(null);
  const statusTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  // Audio & Speech States
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [autoSpeakEnabled] = useState(false);

  // Candidate Answer State & Submission
    const [userAnswer, setUserAnswer] = useState("");
    const [evaluating, setEvaluating] = useState(false);
    const [currentResult, setCurrentResult] = useState(null);

    // Navigation Drawer & Zen Focus Mode
    const [questionDrawerOpen, setQuestionDrawerOpen] = useState(false);
    const [drawerSearch, setDrawerSearch] = useState("");
    const [drawerDifficulty, setDrawerDifficulty] = useState("all");
    const [drawerStatus, setDrawerStatus] = useState("all");
    const [drawerCategory, setDrawerCategory] = useState("all");
    const [focusMode, setFocusMode] = useState(false);

    // Inline Q&A Editor & Personal Note
    const [isEditingQuestion, setIsEditingQuestion] = useState(false);
    const [editQText, setEditQText] = useState("");
    const [editAText, setEditAText] = useState("");
    const [editNoteText, setEditNoteText] = useState("");
    const [savingQuestionEdit, setSavingQuestionEdit] = useState(false);

    // Code Dry-Run Scratchpad
    const [scratchpadOpen, setScratchpadOpen] = useState(false);
    const [scratchCode, setScratchCode] = useState("");
    const [scratchOutput, setScratchOutput] = useState(null);
    const [runningCode, setRunningCode] = useState(false);

    // Past Attempts Modal
    const [attemptsModalOpen, setAttemptsModalOpen] = useState(false);

    // Full Session Results
    const [sessionResults, setSessionResults] = useState({});
    const [sessionCompleted, setSessionCompleted] = useState(false);
    const [sessionDuration, setSessionDuration] = useState(0);

    // Status message for spaced repetition rating
    const [reviewStatusMsg, setReviewStatusMsg] = useState("");

    const handleRateQuestion = async (rating, autoAdvance = true) => {
      const targetSetId = currentQuestion?.setId || interviewSet?._id;
      if (!currentQuestion?._id || !targetSetId || isMockRound) return;
      try {
        const res = await reviewQuestion(targetSetId, currentQuestion._id, rating);
        if (res.success) {
          setQuestions((prev) =>
            prev.map((q) =>
              String(q._id) === String(currentQuestion._id)
                ? { ...q, spacedRepetition: res.spacedRepetition }
                : q
            )
          );
          setReviewStatusMsg(`✓ ${res.message}`);
          if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
          statusTimerRef.current = setTimeout(() => setReviewStatusMsg(""), 3000);
          if (autoAdvance) {
            if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
            const currIdxSnapshot = currentIndex;
            autoAdvanceRef.current = setTimeout(() => {
              setCurrentIndex((prev) =>
                prev === currIdxSnapshot && prev < questions.length - 1 ? prev + 1 : prev
              );
            }, 400);
          }
        }
      } catch (err) {
        console.error("Failed to rate question:", err);
        toast.error("Could not save spaced repetition rating.");
      }
    };

    // Hook for microphone speech recognition
    const {
      isListening,
      transcript,
      startListening,
      stopListening,
      resetTranscript,
      setTranscript
    } = useSpeechRecognition({
      onResultChange: (text) => {
        setUserAnswer(text);
      }
    });

    // Load interview set or sprint queue
    useEffect(() => {
      loadInterview();
      return () => {
        speechEngine.stop();
      };
    }, [id, sprintFilter, isMockRound]);

    const loadInterview = async () => {
      try {
        setLoading(true);
      setSessionResults({});
      setSessionCompleted(false);
      setSessionDuration(0);

      if (isSprintMode) {
        const res = await getDailySprint({ limit: 15, filter: sprintFilter });
        if (res.success) {
          const sprintQs = (res.sprintQuestions || []).map((q) => ({
            ...q,
            _id: q.questionId || q._id
          }));
          setInterviewSet({
            _id: "sprint",
            title: sprintFilter === "weak" ? "Weak Questions Drill" : "Today's Due-Only Sprint",
            topic: "Cross-Set Recall",
            attempts: []
          });
          setQuestions(sprintQs);
          setCurrentIndex(0);
        }
      } else {
        const res = await getInterviewSetById(id);
        if (res.success && res.interviewSet) {
          setInterviewSet(res.interviewSet);
          let qList = res.interviewSet.questions || [];
          if (isMockRound && qList.length > 0) {
            qList = [...qList].sort(() => Math.random() - 0.5).slice(0, Math.min(10, qList.length));
          }
          setQuestions(qList);
          if (qList.length > 0) {
            setCurrentIndex(0);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load interview room:", err);
      toast.error("Failed to load interview questions.");
    } finally {
      setLoading(false);
    }
  };

  const currentQuestion = questions[currentIndex] || null;

  // Question Change Handler
  useEffect(() => {
    if (!currentQuestion) return;

    speechEngine.stop();
    stopListening();
    resetTranscript();
    setShowIdealAnswer(false);
    setReviewStatusMsg("");
    setIsEditingQuestion(false);
    setMockSecondsLeft(90);

    // Pre-populate code scratchpad if question contains fenced JS snippet
    const codeMatch = (currentQuestion.question + "\n" + currentQuestion.answer).match(/```(?:javascript|js)?\n([\s\S]*?)```/i);
    setScratchCode(codeMatch ? codeMatch[1].trim() : "// Write JS snippet to test behavior\nconsole.log('Ready');");
    setScratchOutput(null);

    if (sessionResults[currentQuestion._id]) {
      const prev = sessionResults[currentQuestion._id];
      setUserAnswer(prev.userAnswer || "");
      setCurrentResult(prev);
    } else {
      setUserAnswer("");
      setCurrentResult(null);
    }

    if (autoSpeakEnabled) {
      speakCurrentQuestion(getCleanQuestionText(currentQuestion.question));
    }
  }, [currentIndex, currentQuestion?._id]);

  // Keyboard-first shortcuts (Space, 1, 2, 3, 4, ArrowRight, ArrowLeft)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (["TEXTAREA", "INPUT", "SELECT"].includes(e.target?.tagName)) return;

      if (e.code === "Space" && !isMockRound) {
        e.preventDefault();
        setShowIdealAnswer((prev) => !prev);
      } else if (e.key === "1" && !isMockRound) {
        e.preventDefault();
        handleRateQuestion("again");
      } else if (e.key === "2" && !isMockRound) {
        e.preventDefault();
        handleRateQuestion("hard");
      } else if (e.key === "3" && !isMockRound) {
        e.preventDefault();
        handleRateQuestion("good");
      } else if (e.key === "4" && !isMockRound) {
        e.preventDefault();
        handleRateQuestion("easy");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, currentQuestion?._id, questions.length, showIdealAnswer, isMockRound]);

  // Session duration & Timed Mock countdown timer
  useEffect(() => {
    if (loading || sessionCompleted) return;
    const timer = setInterval(() => {
      setSessionDuration((prev) => prev + 1);
      if (isMockRound) {
        setMockSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, sessionCompleted, isMockRound]);

  useEffect(() => {
    if (isMockRound && !loading && !sessionCompleted && mockSecondsLeft === 0) {
      toast.warning("Mock round time expired — saving your results.");
      handleFinishSession();
    }
  }, [isMockRound, loading, sessionCompleted, mockSecondsLeft]);

  // Speech engine
  const speakCurrentQuestion = (text) => {
    if (!text) return;
    setIsAiSpeaking(true);
    speechEngine.speak(text, {
      rate: 0.95,
      onStart: () => setIsAiSpeaking(true),
      onEnd: () => setIsAiSpeaking(false),
      onError: () => setIsAiSpeaking(false)
    });
  };

  const handleToggleSpeak = () => {
    if (isAiSpeaking) {
      speechEngine.stop();
      setIsAiSpeaking(false);
    } else if (currentQuestion) {
      speakCurrentQuestion(getCleanQuestionText(currentQuestion.question));
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      speechEngine.stop();
      setIsAiSpeaking(false);
      startListening();
    }
  };

  // Submit Answer for Optional Voice Studio
  const handleEvaluate = async () => {
    if (!currentQuestion) return;

    stopListening();
    speechEngine.stop();
    setEvaluating(true);

    const spokenText = (userAnswer || transcript || "").trim();

    const localEval = computeLiveScore(
      currentQuestion.answer,
      spokenText,
      currentQuestion.keywords || []
    );

    let finalScore = localEval.score;
    let matchedKeywords = localEval.matchedKeywords;
    let missedKeywords = localEval.missedKeywords;
    let feedback = localEval.feedback;
    let evaluationSource = "heuristic";

    try {
      const serverRes = await evaluateSpokenAnswer({
        question: currentQuestion.question,
        idealAnswer: currentQuestion.answer,
        userAnswer: spokenText,
        keywords: currentQuestion.keywords || []
      });

      if (serverRes?.success && serverRes.evaluation) {
        const aiEval = serverRes.evaluation;
        finalScore = typeof aiEval.score === "number" ? aiEval.score : localEval.score;
        matchedKeywords = aiEval.matchedKeywords?.length ? aiEval.matchedKeywords : localEval.matchedKeywords;
        missedKeywords = aiEval.missedKeywords?.length ? aiEval.missedKeywords : localEval.missedKeywords;
        feedback = aiEval.feedback || localEval.feedback;
        evaluationSource = aiEval.evaluationSource || "heuristic";
      }
    } catch (err) {
      console.warn("Server AI evaluation fallback to heuristic:", err);
    }

    const evaluationResult = {
      questionId: currentQuestion._id,
      question: currentQuestion.question,
      idealAnswer: currentQuestion.answer,
      userAnswer: spokenText,
      category: currentQuestion.category || interviewSet?.topic || "General",
      score: finalScore,
      matchedKeywords,
      missedKeywords,
      feedback: feedback || "Answer submitted.",
      evaluationSource
    };

    setCurrentResult(evaluationResult);
    setSessionResults((prev) => ({
      ...prev,
      [currentQuestion._id]: evaluationResult
    }));

    if (!isMockRound) {
      setShowIdealAnswer(true);
    }
    setEvaluating(false);
    if (isMockRound && currentIndex < questions.length - 1) {
      toast.success(`Submitted (${finalScore}%). Moving to next question...`);
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
      const currIdxSnapshot = currentIndex;
      autoAdvanceRef.current = setTimeout(() => {
        setCurrentIndex((prev) => (prev === currIdxSnapshot && prev < questions.length - 1 ? prev + 1 : prev));
      }, 600);
    }
  };

  const handleOpenEditQuestion = () => {
    if (!currentQuestion) return;
    setEditQText(currentQuestion.question || "");
    setEditAText(currentQuestion.answer || "");
    setEditNoteText(currentQuestion.personalNote || "");
    setIsEditingQuestion(true);
  };

  const handleSaveQuestionEdit = async () => {
    const targetSetId = currentQuestion?.setId || interviewSet?._id;
    if (!currentQuestion?._id || !targetSetId || targetSetId === "sprint") return;
    try {
      setSavingQuestionEdit(true);
      const res = await updateSingleQuestion(targetSetId, currentQuestion._id, {
        question: editQText,
        answer: editAText,
        personalNote: editNoteText
      });
      if (res?.success && res.question) {
        setQuestions((prev) =>
          prev.map((q) =>
            String(q._id) === String(currentQuestion._id)
              ? { ...q, ...res.question }
              : q
          )
        );
        setIsEditingQuestion(false);
        toast.success("Question & personal example updated.");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not update question.");
    } finally {
      setSavingQuestionEdit(false);
    }
  };

  const handleRunScratchpad = async () => {
    setRunningCode(true);
    const out = await executeJavaScript(scratchCode, 3000);
    setScratchOutput(out);
    setRunningCode(false);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      handleFinishSession();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleShuffle = () => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    setQuestions(shuffled);
    setCurrentIndex(0);
  };

  const handleFinishSession = async () => {
    speechEngine.stop();
    stopListening();
    setSessionCompleted(true);

    const answeredList = Object.values(sessionResults);
    const avgScore =
      answeredList.length > 0
        ? Math.round(answeredList.reduce((acc, r) => acc + (r.score || 0), 0) / answeredList.length)
        : 0;

    if (isSprintMode) return;

    try {
      await saveInterviewAttempt(id, {
        mode: isMockRound || enableVoiceMode ? "mock" : "practice",
        totalQuestions: questions.length,
        questionsAnswered: answeredList.length,
        averageScore: avgScore,
        durationSeconds: sessionDuration,
        results: answeredList
      });
    } catch (err) {
      console.error("Failed to save interview attempt:", err);
    }
  };

  // Clean question text so leaked answers or headers are NEVER displayed in the question card
  const getCleanQuestionText = (qStr) => {
    if (!qStr) return "";
    let clean = qStr.replace(/^.*?\(\d+\s*questions?\)\s*/i, "");
    clean = clean.replace(/^Q(?:uestion)?\s*\d*[\):.-]\s*/i, "");
    clean = clean.replace(/^[:.)-\s]+/, "");
    // Check if answer is leaked inside question (strict match so words like "answer" or "transactions" aren't truncated)
    const ansIdx = clean.search(/\s+(?:ans(?:wer)?\s*[:.)\-]|\bans|\bA\s*[\):\-])\s+/i);
    if (ansIdx !== -1) {
      clean = clean.slice(0, ansIdx);
    }
    return clean.trim();
  };

  // Clean model answer so if it was leaked in question, it's displayed properly in revealed state
  const getCleanAnswerText = (qObj) => {
    if (!qObj) return "";
    let ans = qObj.answer || "";
    // If answer was placeholder or fallback, but question contained leaked answer
    const leakedMatch = qObj.question?.match(/\s+(?:ans(?:wer)?\s*[:.)\-]|\bans|\bA\s*[\):\-])\s+([\s\S]*)$/i);
    if (leakedMatch && (!ans || ans.includes("Review core concept") || ans.includes("Review the model answer"))) {
      ans = leakedMatch[1].trim();
    }
    return ans.replace(/^ans(?:wer)?\s*[:.)-]?\s*/i, "").trim();
  };

  // Helper to render code snippets inside technical questions & answers
  const renderFormattedContent = (text, isQuestion = false) => {
    if (!text) return null;
    const textClass = isQuestion
      ? "text-base sm:text-lg font-semibold text-zinc-100 leading-snug whitespace-pre-wrap"
      : "text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-sans my-2";

    if (text.includes("```")) {
      const parts = text.split(/(```[\s\S]*?```)/g);
      return parts.map((part, i) => {
        if (!part.trim()) return null;
        if (part.startsWith("```") && part.endsWith("```")) {
          const lines = part.slice(3, -3).trim().split("\n");
          const firstLine = lines[0].trim();
          const knownLangs = [
            "javascript", "js", "jsx", "tsx", "ts", "typescript",
            "html", "css", "json", "bash", "sh", "text", "plaintext", "sql", "python", "java"
          ];
          const lang = knownLangs.includes(firstLine.toLowerCase())
            ? firstLine.toLowerCase()
            : "javascript";
          const code = (knownLangs.includes(firstLine.toLowerCase()) ? lines.slice(1) : lines).join("\n");
          return <CodeSnippet key={i} code={code} language={lang} className="my-3" />;
        }
        return isQuestion ? (
          <h2 key={i} className={textClass}>
            {part.trim()}
          </h2>
        ) : (
          <p key={i} className={textClass}>
            {part}
          </p>
        );
      });
    }

    return isQuestion ? (
      <h2 className={textClass}>{text}</h2>
    ) : (
      <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-sans">
        {text}
      </p>
    );
  };

  const renderAnswerContent = (text) => renderFormattedContent(text, false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="space-y-3">
          <div className="w-6 h-6 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-zinc-400">Loading interview room...</p>
        </div>
      </div>
    );
  }

  if (!interviewSet || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <Card className="max-w-md w-full p-6 space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-base font-semibold text-zinc-100">No questions found in this set</h2>
          <p className="text-xs text-zinc-400">
            This interview set doesn't have any extracted questions.
          </p>
          <Button variant="secondary" onClick={() => navigate("/interview")} className="w-full">
            Back to Interview Hub
          </Button>
        </Card>
      </div>
    );
  }

  // Session Summary Screen
  if (sessionCompleted) {
    const answeredList = Object.values(sessionResults);
    const avgScore =
      answeredList.length > 0
        ? Math.round(answeredList.reduce((acc, r) => acc + (r.score || 0), 0) / answeredList.length)
        : 0;

    const minutes = Math.floor(sessionDuration / 60);
    const seconds = sessionDuration % 60;

    return (
      <div className="min-h-screen p-4 sm:p-6 lg:p-10 max-w-4xl mx-auto flex items-center justify-center font-sans">
        <Card className="w-full space-y-6 p-4 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-4 min-w-0">
              <ReadinessRing score={avgScore} size={68} />
              <div className="space-y-1 min-w-0">
                <Badge variant="success" icon={Trophy}>Session Completed</Badge>
                <h1 className="text-xl font-bold text-zinc-100 tracking-tight">
                  Practice Session Summary
                </h1>
                <p className="text-xs text-zinc-400 font-mono truncate">
                  {interviewSet.title} • {interviewSet.topic}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                setSessionResults({});
                setCurrentIndex(0);
                setSessionCompleted(false);
                setSessionDuration(0);
              }}
            >
              Restart
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricCard
              label="Overall Score"
              value={`${avgScore}%`}
              subtext={avgScore >= 75 ? "High Readiness" : "Needs Review"}
            />
            <MetricCard
              label="Questions"
              value={`${answeredList.length}/${questions.length}`}
              subtext="Reviewed"
            />
            <MetricCard
              label="Duration"
              value={`${minutes}m ${seconds}s`}
              subtext="Total Practice"
            />
            <MetricCard
              label="Mode"
              value={enableVoiceMode ? "Voice Drill" : "Active Recall"}
              subtext="Self-Study"
            />
          </div>

          <div className="space-y-3">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
              Question Breakdown ({questions.length})
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const res = sessionResults[q._id];
                return (
                  <div
                    key={q._id}
                    className="p-3 rounded-md bg-zinc-900/60 border border-zinc-800/80 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-medium text-zinc-200 flex-1">
                        Q{idx + 1}: {getCleanQuestionText(q.question)}
                      </span>
                      <div className="shrink-0 text-right">
                        {res ? (
                          <Badge
                            variant={res.score >= 75 ? "success" : res.score >= 50 ? "warning" : "danger"}
                          >
                            {res.score}%
                          </Badge>
                        ) : (
                          <Badge variant="neutral">Skipped</Badge>
                        )}
                      </div>
                    </div>
                    {res?.userAnswer && (
                      <p className="text-zinc-400 italic text-[11px] font-mono">
                        Your answer: &quot;{res.userAnswer}&quot;
                      </p>
                    )}
                    {isMockRound && (
                      <div className="p-2 rounded bg-[#08090C] border border-white/[0.06] text-[11px] text-zinc-300">
                        <span className="text-indigo-400 font-mono uppercase text-[10px] block mb-0.5">
                          Model Benchmark
                        </span>
                        {getCleanAnswerText(q)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-4 border-t border-zinc-800">
            <Button variant="outline" onClick={() => navigate("/interview")} className="w-full sm:w-auto">
              Back to Interview Hub
            </Button>
            <Button variant="primary" onClick={() => navigate("/revision")} className="w-full sm:w-auto">
              Open Revision Center
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-zinc-100 font-sans flex flex-col justify-between">
      {/* Top Header Command Bar */}
      <header className="bg-[#0E1015] border-b border-white/[0.08] px-3 sm:px-8 py-2.5 sticky top-0 z-20 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        {/* Left: Back & Breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeft}
            onClick={() => {
              speechEngine.stop();
              stopListening();
              navigate("/interview");
            }}
            title="Exit Room"
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-xs sm:text-sm font-semibold text-zinc-100 truncate">
                {interviewSet.title}
              </h2>
              <Badge variant="neutral" size="sm" className="hidden xs:inline-flex shrink-0">{interviewSet.topic}</Badge>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 flex flex-wrap items-center gap-2">
              <span>Q {currentIndex + 1} / {questions.length}</span>
              {questions.length > 20 && (
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-zinc-400">Jump:</span>
                  <input
                    type="number"
                    min="1"
                    max={questions.length}
                    placeholder="#"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val) && val >= 1 && val <= questions.length) {
                          setCurrentIndex(val - 1);
                          e.target.value = "";
                        }
                      }
                    }}
                    className="w-12 sm:w-14 px-1.5 py-0.5 bg-zinc-900 border border-zinc-700/80 rounded text-xs sm:text-[11px] font-mono text-zinc-100 text-center focus:outline-none focus:border-indigo-400"
                    title={`Type question 1-${questions.length} and press Enter`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center: Command Shortcuts Legend or Mock Timer */}
        {isMockRound ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs font-mono">
            <Timer size={13} className="text-rose-400" />
            <span className={mockSecondsLeft <= 15 ? "text-rose-400 font-bold animate-pulse" : "text-zinc-200"}>
              {Math.floor(mockSecondsLeft / 60)}:{String(mockSecondsLeft % 60).padStart(2, "0")}
            </span>
            <span className="text-zinc-400 hidden sm:inline">Mock Timer</span>
          </div>
        ) : !focusMode && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded-md border border-zinc-800 text-[11px] font-mono text-zinc-400">
            <span className="text-zinc-500">Shortcuts:</span>
            <span className="flex items-center gap-1 text-zinc-300">
              <Kbd>Space</Kbd> Reveal
            </span>
            <span className="text-zinc-700">•</span>
            <span className="flex items-center gap-1 text-zinc-300">
              <Kbd>1-4</Kbd> Rate
            </span>
            <span className="text-zinc-700">•</span>
            <span className="flex items-center gap-1 text-zinc-300">
              <Kbd>→</Kbd> Next
            </span>
          </div>
        )}

        {/* Right: Practice Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isSprintMode && (interviewSet?.attempts?.length || 0) > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={History}
              onClick={() => setAttemptsModalOpen(true)}
              title="Past Attempt History"
            />
          )}

          <Button
            variant="outline"
            size="sm"
            icon={ListFilter}
            onClick={() => setQuestionDrawerOpen(true)}
            title="Browse & Filter Questions"
          >
            <span className="hidden md:inline">Questions</span>
          </Button>

          <Button
            variant={focusMode ? "indigo" : "ghost"}
            size="sm"
            icon={focusMode ? Minimize2 : Maximize2}
            onClick={() => setFocusMode((prev) => !prev)}
            title={focusMode ? "Exit Zen Focus" : "Zen Focus Mode"}
          >
            <span className="hidden xl:inline">{focusMode ? "Exit Zen" : "Zen"}</span>
          </Button>

          {!isMockRound && (
            <Button
              variant={enableVoiceMode ? "success" : "outline"}
              size="sm"
              icon={enableVoiceMode ? Mic : MicOff}
              onClick={() => {
                if (enableVoiceMode) {
                  stopListening();
                  speechEngine.stop();
                }
                setEnableVoiceMode((prev) => !prev);
              }}
              title="Toggle candidate voice recording drill"
            >
              <span className="sm:hidden">{enableVoiceMode ? "Voice" : "Mic"}</span>
              <span className="hidden sm:inline">{enableVoiceMode ? "Voice Drill: ON" : "Voice Drill: OFF"}</span>
            </Button>
          )}

          <Button variant="secondary" size="sm" onClick={handleFinishSession}>
            <span className="sm:hidden">Finish</span>
            <span className="hidden sm:inline">{isMockRound ? "Submit Mock" : "Finish Review"}</span>
          </Button>
        </div>
      </header>

      {/* High-Precision Progress Bar */}
      {!focusMode && (
        <div className="w-full h-1 bg-zinc-900">
          <div
            className="h-full bg-zinc-200 transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      )}

      {/* Main Studio Arena */}
      <main className={`flex-1 mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-5 ${focusMode ? "max-w-3xl flex flex-col justify-center" : "max-w-4xl"}`}>
        {/* QUESTION CARD */}
        <Card className="space-y-4">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="accent" size="sm">
                Question #{currentIndex + 1} of {questions.length}
              </Badge>
              <Badge variant="neutral" size="sm">
                {currentQuestion.category || currentQuestion.track || interviewSet.topic}
              </Badge>
              <Badge
                variant={
                  currentQuestion.difficulty === "hard"
                    ? "danger"
                    : currentQuestion.difficulty === "easy"
                    ? "success"
                    : "warning"
                }
                size="sm"
              >
                {currentQuestion.difficulty || "medium"}
              </Badge>
            </div>

            <div className="flex items-center gap-1.5">
              {!isMockRound && !isSprintMode && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Edit3}
                  onClick={handleOpenEditQuestion}
                  title="Edit Q&A or Add Personal Example"
                >
                  <span className="hidden sm:inline">Edit</span>
                </Button>
              )}
              <Button
                variant={scratchpadOpen ? "indigo" : "ghost"}
                size="sm"
                icon={Terminal}
                onClick={() => setScratchpadOpen((prev) => !prev)}
                title="Open JS Code Dry-Run Scratchpad"
              >
                <span className="hidden sm:inline">Scratchpad</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={isAiSpeaking ? VolumeX : Volume2}
                onClick={handleToggleSpeak}
                title="Pronounce technical question"
              >
                {isAiSpeaking ? "Stop Audio" : "Listen"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2">
              {renderFormattedContent(getCleanQuestionText(currentQuestion.question), true)}
            </div>

            {currentQuestion.personalNote && (
              <div className="p-3 rounded-md bg-emerald-500/[0.06] border border-emerald-500/25 text-xs text-emerald-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 block mb-0.5">
                  My Project Example / Hook
                </span>
                {currentQuestion.personalNote}
              </div>
            )}

            {/* Inline Q&A & Personal Example Editor */}
            {isEditingQuestion && (
              <div className="p-3.5 rounded-lg bg-[#08090C] border border-indigo-500/30 space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-indigo-400">
                  Edit Question & Personal Example
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-zinc-400 block">Question</label>
                  <textarea
                    rows={2}
                    value={editQText}
                    onChange={(e) => setEditQText(e.target.value)}
                    className="w-full p-2.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-zinc-400 block">Model Answer</label>
                  <textarea
                    rows={4}
                    value={editAText}
                    onChange={(e) => setEditAText(e.target.value)}
                    className="w-full p-2.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-zinc-400 block">
                    My Project Example / Real-World Hook
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. In StudyFlow, I used Mongoose indexes and JWT middleware for..."
                    value={editNoteText}
                    onChange={(e) => setEditNoteText(e.target.value)}
                    className="w-full p-2.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsEditingQuestion(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="indigo"
                    size="sm"
                    icon={Save}
                    loading={savingQuestionEdit}
                    onClick={handleSaveQuestionEdit}
                  >
                    Save Changes
                  </Button>
                </div>
              </div>
            )}

            {/* JS Dry-Run Scratchpad */}
            {scratchpadOpen && (
              <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.1] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                    <Terminal size={13} className="text-indigo-400" />
                    JavaScript Dry-Run Sandbox
                  </span>
                  <Button
                    variant="indigo"
                    size="sm"
                    icon={Play}
                    loading={runningCode}
                    onClick={handleRunScratchpad}
                  >
                    Run Code
                  </Button>
                </div>
                <textarea
                  rows={5}
                  value={scratchCode}
                  onChange={(e) => setScratchCode(e.target.value)}
                  className="w-full p-2.5 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
                {scratchOutput && (
                  <div className="p-2.5 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono space-y-1">
                    {scratchOutput.error ? (
                      <div className="text-rose-400">{scratchOutput.error}</div>
                    ) : (
                      <>
                        {(scratchOutput.logs || []).map((l, i) => (
                          <div key={i} className="text-emerald-300">
                            &gt; {l.text}
                          </div>
                        ))}
                        {scratchOutput.result !== null && scratchOutput.result !== undefined && (
                          <div className="text-indigo-300">=&gt; {scratchOutput.result}</div>
                        )}
                        {(!scratchOutput.logs || scratchOutput.logs.length === 0) &&
                          (scratchOutput.result === null || scratchOutput.result === undefined) && (
                            <div className="text-zinc-500">Executed ({scratchOutput.executionTimeMs}ms) — no output</div>
                          )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Spacebar Reveal Button (hidden during Timed Mock Round) */}
            {!isMockRound ? (
              <Button
                variant={showIdealAnswer ? "secondary" : "indigo"}
                size="lg"
                className="w-full"
                shortcut="Space"
                icon={showIdealAnswer ? EyeOff : Eye}
                onClick={() => setShowIdealAnswer((prev) => !prev)}
              >
                {showIdealAnswer ? "Hide Model Answer" : "Reveal Model Answer & Key Concepts"}
              </Button>
            ) : (
              <div className="p-2.5 rounded-md bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200 font-mono text-center">
                Timed Mock Mode: Model answers stay hidden until you submit the round.
              </div>
            )}
          </CardContent>
        </Card>

        {/* MODEL ANSWER & CONCEPT BREAKDOWN (REVEALED STATE) */}
        <AnimatePresence>
          {showIdealAnswer && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="space-y-4"
            >
              {/* Standard Technical English Answer */}
              <Card>
                <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-zinc-400" />
                    <CardTitle className="text-xs uppercase font-mono tracking-wider text-zinc-300">
                      Standard Technical Benchmark
                    </CardTitle>
                  </div>
                  <Badge variant="neutral" size="sm">Interview Standard</Badge>
                </CardHeader>

                <CardContent className="space-y-4">
                  {renderAnswerContent(getCleanAnswerText(currentQuestion))}

                  {/* Expected Interview Keywords */}
                  {currentQuestion.keywords?.length > 0 && (
                    <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-500 block">
                        Expected Technical Keywords
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {currentQuestion.keywords.map((kw, i) => (
                          <Badge key={i} variant="accent" size="sm">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Marathi Concept Breakdown */}
              {currentQuestion.marathiExplanation && (
                <Card className="border-amber-500/20 bg-amber-500/[0.03]">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-semibold uppercase tracking-wider">
                      <Brain size={14} />
                      <span>💡 Concept Explanation (मराठी स्पष्टीकरण)</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                      {currentQuestion.marathiExplanation}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Spaced Repetition Active Recall Rating Suite */}
              <Card>
                <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <RotateCcw size={14} className="text-zinc-400" />
                    <span className="text-xs font-mono font-semibold text-zinc-300 uppercase tracking-wider">
                      Active Recall Self-Rating
                    </span>
                  </div>
                  {reviewStatusMsg && (
                    <span className="text-emerald-400 font-mono text-xs font-semibold animate-pulse">
                      {reviewStatusMsg}
                    </span>
                  )}
                </CardHeader>

                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <Button
                      variant="danger"
                      shortcut="1"
                      className="h-auto py-3 flex-col gap-1 text-center"
                      onClick={() => handleRateQuestion("again")}
                    >
                      <span className="font-semibold text-xs">Again</span>
                      <span className="text-[10px] text-zinc-400 font-mono">1 Day</span>
                    </Button>

                    <Button
                      variant="outline"
                      shortcut="2"
                      className="h-auto py-3 flex-col gap-1 text-center border-amber-500/30 text-amber-300"
                      onClick={() => handleRateQuestion("hard")}
                    >
                      <span className="font-semibold text-xs">Hard</span>
                      <span className="text-[10px] text-zinc-400 font-mono">~1-2 Days</span>
                    </Button>

                    <Button
                      variant="warning"
                      shortcut="3"
                      className="h-auto py-3 flex-col gap-1 text-center"
                      onClick={() => handleRateQuestion("good")}
                    >
                      <span className="font-semibold text-xs">Good</span>
                      <span className="text-[10px] text-zinc-400 font-mono">In 3+ Days</span>
                    </Button>

                    <Button
                      variant="success"
                      shortcut="4"
                      className="h-auto py-3 flex-col gap-1 text-center"
                      onClick={() => handleRateQuestion("easy")}
                    >
                      <span className="font-semibold text-xs">Mastered</span>
                      <span className="text-[10px] text-zinc-400 font-mono">In 7+ Days</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* OPTIONAL CANDIDATE VOICE STUDIO (ONLY WHEN EXPLICITLY TOGGLED ON) */}
        {enableVoiceMode && (
          <Card className="border-emerald-500/30">
            <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isListening ? "bg-emerald-400 animate-ping" : "bg-zinc-600"}`} />
                <CardTitle className="text-xs uppercase font-mono tracking-wider text-zinc-300">
                  Optional Candidate Spoken Dictation
                </CardTitle>
              </div>
              {userAnswer && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={RotateCcw}
                  onClick={() => {
                    resetTranscript();
                    setUserAnswer("");
                    setCurrentResult(null);
                  }}
                  title="Clear Answer"
                />
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center gap-3 py-4 bg-zinc-950/60 rounded-md border border-zinc-800/80">
                <VoiceWaveVisualizer
                  isActive={isListening || isAiSpeaking}
                  role={isListening ? "candidate" : "interviewer"}
                  label={isListening ? "Listening to your spoken answer..." : "Microphone Ready"}
                />

                <Button
                  variant={isListening ? "danger" : "indigo"}
                  size="lg"
                  icon={isListening ? MicOff : Mic}
                  onClick={handleToggleMic}
                  className="rounded-full px-6"
                >
                  {isListening ? "Stop Recording" : "Start Voice Recording"}
                </Button>
              </div>

              <textarea
                rows={3}
                placeholder="Dictated spoken answer will appear here, or type manually..."
                value={userAnswer}
                onChange={(e) => {
                  setUserAnswer(e.target.value);
                  setTranscript(e.target.value);
                }}
                className="w-full p-3 rounded-md bg-zinc-950 border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 font-mono leading-relaxed"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-500">
                  {userAnswer ? userAnswer.trim().split(/\s+/).filter(Boolean).length : 0} words
                </span>

                <Button
                  variant="primary"
                  size="sm"
                  icon={CheckCircle2}
                  loading={evaluating}
                  disabled={evaluating || !userAnswer.trim()}
                  onClick={handleEvaluate}
                >
                  Submit & Score
                </Button>
              </div>

              {/* Inline Immediate Voice Evaluation Scorecard */}
              {currentResult && (
                <div className="p-4 rounded-lg bg-[#08090C] border border-indigo-500/30 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <ReadinessRing score={currentResult.score} size={64} label="Score" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            currentResult.score >= 75
                              ? "success"
                              : currentResult.score >= 50
                              ? "warning"
                              : "danger"
                          }
                          size="sm"
                        >
                          {currentResult.score >= 75
                            ? "Interview Ready"
                            : currentResult.score >= 50
                            ? "Solid Start"
                            : "Needs More Keywords"}
                        </Badge>
                        <Badge variant={currentResult.evaluationSource === "ai" ? "accent" : "neutral"} size="sm">
                          {currentResult.evaluationSource === "ai" ? "AI Graded" : "Offline Keyword Match"}
                        </Badge>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                        {currentResult.feedback}
                      </p>
                    </div>
                  </div>

                  {(currentResult.matchedKeywords?.length > 0 || currentResult.missedKeywords?.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.06]">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-mono uppercase text-emerald-400 block">
                          Matched Concepts ({currentResult.matchedKeywords?.length || 0})
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {(currentResult.matchedKeywords || []).length > 0 ? (
                            currentResult.matchedKeywords.map((kw, i) => (
                              <Badge key={i} variant="success" size="sm">
                                {kw}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-[11px] text-zinc-500">No target keywords detected yet</span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] font-mono uppercase text-amber-400 block">
                          Include Next Time ({currentResult.missedKeywords?.length || 0})
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {(currentResult.missedKeywords || []).length > 0 ? (
                            currentResult.missedKeywords.map((kw, i) => (
                              <Badge key={i} variant="warning" size="sm">
                                {kw}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-[11px] text-emerald-400">All key concepts covered!</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      {/* Question Navigator & Filter Drawer */}
      <Drawer
        isOpen={questionDrawerOpen}
        onClose={() => setQuestionDrawerOpen(false)}
        title={`All Questions (${questions.length})`}
        icon={ListFilter}
        width="max-w-lg"
      >
        <div className="space-y-4">
          <input
            type="text"
            value={drawerSearch}
            onChange={(e) => setDrawerSearch(e.target.value)}
            placeholder="Search question text or category..."
            className="w-full h-10 sm:h-9 px-3 rounded-md bg-[#08090C] border border-white/[0.1] text-base sm:text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
          />

          <div className="flex flex-wrap gap-1.5">
            {["all", "easy", "medium", "hard"].map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDrawerDifficulty(diff)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono capitalize border cursor-pointer ${
                  drawerDifficulty === diff
                    ? "bg-indigo-600 border-indigo-500 text-white font-semibold"
                    : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All Status" },
              { id: "due", label: "Due / Weak" },
              { id: "mastered", label: "Mastered" },
              { id: "unreviewed", label: "Unreviewed" }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setDrawerStatus(st.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                  drawerStatus === st.id
                    ? "bg-zinc-100 border-zinc-100 text-zinc-950 font-semibold"
                    : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {["all", ...new Set(questions.map((q) => q.category).filter(Boolean))].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setDrawerCategory(cat)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                  drawerCategory === cat
                    ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-semibold"
                    : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {cat === "all" ? "All Categories" : cat}
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.06]">
            {questions
              .map((q, idx) => ({ q, idx }))
              .filter(({ q }) => {
                const diff = (q.difficulty || "medium").toLowerCase();
                if (drawerDifficulty !== "all" && diff !== drawerDifficulty) return false;
                if (drawerCategory !== "all" && (q.category || "General") !== drawerCategory) return false;

                const sr = q.spacedRepetition || {};
                const status = sr.status || "new";
                const reviewCount = sr.reviewCount || 0;
                const isDue = sr.nextReviewDate ? new Date(sr.nextReviewDate) <= new Date() : status !== "mastered";

                if (drawerStatus === "mastered" && status !== "mastered") return false;
                if (drawerStatus === "due" && status !== "learning" && !isDue) return false;
                if (drawerStatus === "unreviewed" && (reviewCount > 0 || status !== "new" || sessionResults[q._id])) return false;

                if (drawerSearch.trim()) {
                  const s = drawerSearch.toLowerCase();
                  return (
                    q.question?.toLowerCase().includes(s) ||
                    q.category?.toLowerCase().includes(s)
                  );
                }
                return true;
              })
              .map(({ q, idx }) => (
                <button
                  key={q._id || idx}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setQuestionDrawerOpen(false);
                  }}
                  className={`w-full text-left p-3 rounded-lg border transition-colors space-y-1 cursor-pointer ${
                    idx === currentIndex
                      ? "bg-[#1C202C] border-indigo-500/50"
                      : "bg-[#08090C] border-white/[0.06] hover:border-white/[0.16]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-indigo-400 font-bold">
                      Q#{idx + 1} • {q.category || interviewSet.topic}
                    </span>
                    <Badge
                      variant={
                        q.difficulty === "hard"
                          ? "danger"
                          : q.difficulty === "easy"
                          ? "success"
                          : "warning"
                      }
                      size="sm"
                    >
                      {q.difficulty || "medium"}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-200 line-clamp-2 leading-snug">
                    {getCleanQuestionText(q.question)}
                  </p>
                </button>
              ))}
          </div>
        </div>
      </Drawer>

      {/* Past Attempts & Category Weakness Modal */}
      <Modal
        isOpen={attemptsModalOpen}
        onClose={() => setAttemptsModalOpen(false)}
        title="Past Attempts"
        icon={History}
        maxWidth="max-w-lg"
      >
        <div className="space-y-2.5">
          {[...(interviewSet?.attempts || [])].reverse().slice(0, 10).map((att) => (
            <div
              key={att._id}
              className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Badge variant={att.mode === "mock" ? "accent" : "neutral"} size="sm">
                    {att.mode === "mock" ? "Timed Mock" : "Practice"}
                  </Badge>
                  <span className="text-xs font-mono text-zinc-300">
                    {att.questionsAnswered}/{att.totalQuestions} answered
                  </span>
                </div>
                <p className="text-[11px] font-mono text-zinc-500">
                  {new Date(att.date).toLocaleString()} • {Math.floor((att.durationSeconds || 0) / 60)}m {(att.durationSeconds || 0) % 60}s
                </p>
              </div>
              <Badge
                variant={att.averageScore >= 75 ? "success" : att.averageScore >= 50 ? "warning" : "danger"}
                size="sm"
              >
                {att.averageScore}%
              </Badge>
            </div>
          ))}
        </div>
      </Modal>

      {/* Bottom Fixed Action Bar */}
      <footer className="bg-[#0E1015] border-t border-white/[0.08] px-3 sm:px-8 py-3 sticky bottom-0 z-20 flex items-center justify-between gap-2 sm:gap-3 shadow-[0_-1px_0_rgba(255,255,255,0.06)]">
        <Button
          variant="outline"
          size="sm"
          icon={ChevronLeft}
          disabled={currentIndex === 0}
          onClick={handlePrev}
        >
          <span className="sm:hidden">Prev</span>
          <span className="hidden sm:inline">Previous</span>
        </Button>

        <div className="flex items-center gap-2">
          {!isMockRound && (
            <Button
              variant="outline"
              size="sm"
              shortcut="Space"
              onClick={() => setShowIdealAnswer((prev) => !prev)}
              className="hidden sm:inline-flex"
            >
              {showIdealAnswer ? "Hide" : "Reveal"}
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            icon={Shuffle}
            onClick={handleShuffle}
            title="Randomize Questions"
          />
        </div>

        <Button
          variant="indigo"
          size="sm"
          icon={ChevronRight}
          onClick={handleNext}
        >
          <span className="sm:hidden">
            {currentIndex === questions.length - 1 ? "Finish" : "Next"}
          </span>
          <span className="hidden sm:inline">
            {currentIndex === questions.length - 1 ? "Finish Session" : "Next Question"}
          </span>
        </Button>
      </footer>
    </div>
  );
};

export default InterviewRoomPage;
