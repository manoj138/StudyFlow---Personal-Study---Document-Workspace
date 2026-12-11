import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Check,
  RefreshCw,
  Flame,
  BookOpen,
  Trash2,
  ArrowRight,
  Search,
  CheckCircle2,
  MessageSquare,
  Headphones
} from "lucide-react";
import {
  getDailyPolisherContext,
  polishEnglishText,
  markSentencePracticed,
  deletePolishedSentence
} from "../services/englishPolisherService";
import speechEngine from "../utils/speechSynthesis";
import { useSpeechRecognition } from "../utils/speechRecognition";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  PageHeader,
  MetricCard,
  ReadinessRing
} from "../components/ui";

const computeWordDiff = (original = "", improved = "") => {
  const a = String(original).trim().split(/\s+/).filter(Boolean);
  const b = String(improved).trim().split(/\s+/).filter(Boolean);
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i].toLowerCase().replace(/[^a-z0-9]/g, "") === b[j].toLowerCase().replace(/[^a-z0-9]/g, "")) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }
  const tokens = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i].toLowerCase().replace(/[^a-z0-9]/g, "") === b[j].toLowerCase().replace(/[^a-z0-9]/g, "")) {
      tokens.push({ type: "same", text: b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ type: "del", text: a[i] });
      i++;
    } else {
      tokens.push({ type: "add", text: b[j] });
      j++;
    }
  }
  while (i < m) tokens.push({ type: "del", text: a[i++] });
  while (j < n) tokens.push({ type: "add", text: b[j++] });
  return tokens;
};

const computeShadowAccuracy = (target = "", spoken = "") => {
  const targetWords = String(target).toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean);
  const spokenSet = new Set(String(spoken).toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean));
  if (targetWords.length === 0 || spokenSet.size === 0) return 0;
  const matched = targetWords.filter((w) => spokenSet.has(w)).length;
  return Math.round((matched / targetWords.length) * 100);
};

export const EnglishPolisherPage = () => {
  const [topicOffset, setTopicOffset] = useState(0);
  const [dailyTopic, setDailyTopic] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const [selectedTopicCategory, setSelectedTopicCategory] = useState("all");
  const [streakDays, setStreakDays] = useState(0);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Input Mode: "daily" | "free"
  const [mode, setMode] = useState("daily");
  const [customTopic, setCustomTopic] = useState("");
  const [inputText, setInputText] = useState("");
  const [polishing, setPolishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Active Result
  const [result, setResult] = useState(null);
  const [copiedId, setCopiedId] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.9);
  const [historySearch, setHistorySearch] = useState("");

  // Repeat-to-verify & Shadowing Mic state
  const [activeMicTarget, setActiveMicTarget] = useState("input"); // "input" | "repeat"
  const [repeatTranscript, setRepeatTranscript] = useState("");
  const [shadowStage, setShadowStage] = useState("idle"); // idle | listening_ai | beat | speaking
  const [shadowBeat, setShadowBeat] = useState(3);
  const shadowTimerRef = useRef(null);

  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition({ lang: "en-US" });

  useEffect(() => {
    const live = `${transcript} ${interimTranscript}`.trim();
    if (!live) return;
    if (activeMicTarget === "repeat") {
      setRepeatTranscript(live);
    } else {
      setInputText(live);
    }
  }, [transcript, interimTranscript, activeMicTarget]);

  useEffect(() => {
    loadContext(topicOffset);
    return () => {
      speechEngine.stop();
      if (shadowTimerRef.current) clearInterval(shadowTimerRef.current);
    };
  }, [topicOffset]);

  const loadContext = async (offsetVal) => {
    try {
      setLoading(true);
      const res = await getDailyPolisherContext(offsetVal);
      if (res?.success) {
        setDailyTopic(res.dailyTopic || null);
        setAllTopics(res.topics || []);
        setStreakDays(res.streakDays || 0);
        setHistory(res.history || []);
      }
    } catch (err) {
      console.error("Failed to load English Polisher context:", err);
      setErrorMsg("Could not load daily speaking prompt.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMic = (targetMode) => {
    if (isListening) {
      stopListening();
      if (targetMode === "repeat" && result?._id) {
        markSentencePracticed(result._id)
          .then((res) => {
            if (res?.success && res.entry) {
              setResult(res.entry);
              setHistory((prev) =>
                prev.map((h) => (h._id === res.entry._id ? res.entry : h))
              );
            }
          })
          .catch(() => {});
      }
      return;
    }

    speechEngine.stop();
    setIsSpeaking(false);
    setActiveMicTarget(targetMode);
    resetTranscript();
    if (targetMode === "repeat") {
      setRepeatTranscript("");
    }
    startListening();
  };

  const handleStartShadowing = () => {
    if (!result?.easyEnglish) return;
    stopListening();
    speechEngine.stop();
    resetTranscript();
    setRepeatTranscript("");
    setActiveMicTarget("repeat");

    const startBeatCountdown = () => {
      if (shadowTimerRef.current) clearInterval(shadowTimerRef.current);
      setIsSpeaking(false);
      setShadowStage("beat");
      setShadowBeat(3);
      let count = 3;
      shadowTimerRef.current = setInterval(() => {
        count -= 1;
        if (count <= 0) {
          clearInterval(shadowTimerRef.current);
          shadowTimerRef.current = null;
          setShadowStage("speaking");
          startListening();
        } else {
          setShadowBeat(count);
        }
      }, 900);
    };

    if (speechEngine.isSupported) {
      setShadowStage("listening_ai");
      setIsSpeaking(true);
      speechEngine.speak(result.easyEnglish, {
        rate: speechRate,
        onEnd: startBeatCountdown,
        onError: startBeatCountdown
      });
    } else {
      startBeatCountdown();
    }
  };

  const handlePolish = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (isListening) {
      stopListening();
    }

    if (!inputText.trim()) {
      setErrorMsg("Please speak or type your English sentence first.");
      return;
    }

    const activeTopicLabel =
      mode === "daily"
        ? dailyTopic?.topic || "Daily Speaking"
        : customTopic.trim() || "Free Speaking";

    try {
      setPolishing(true);
      const res = await polishEnglishText({
        originalText: inputText.trim(),
        topic: activeTopicLabel,
        autoSave: true
      });

      if (res?.success && res.result) {
        setResult(res.result);
        setRepeatTranscript("");
        if (res.result._id) {
          setHistory((prev) => [res.result, ...prev]);
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Failed to polish sentence.");
    } finally {
      setPolishing(false);
    }
  };

  const handleSpeak = (text) => {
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

  const handleCopy = (id, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const handleDeleteEntry = async (id) => {
    try {
      await deletePolishedSentence(id);
      setHistory((prev) => prev.filter((item) => item._id !== id));
      if (result?._id === id) {
        setResult(null);
      }
    } catch (err) {
      console.error("Failed to delete phrase:", err);
    }
  };

  const filteredHistory = history.filter((item) => {
    if (!historySearch.trim()) return true;
    const q = historySearch.toLowerCase();
    return (
      item.originalText?.toLowerCase().includes(q) ||
      item.easyEnglish?.toLowerCase().includes(q) ||
      item.topic?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // ENGLISH COACH"
        title="Daily English Sentence Polisher"
        description="Speak or type your natural broken English — StudyFlow turns it into simple, grammatically correct, interview-ready English with clear explanations."
        badge="Spoken English"
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        <MetricCard
          label="Speaking Streak"
          value={`${streakDays} Day${streakDays === 1 ? "" : "s"}`}
          subtext="Daily Consistency"
          icon={Flame}
        />
        <MetricCard
          label="Polished Phrasebook"
          value={history.length}
          subtext="Saved Sentences"
          icon={BookOpen}
        />
        <MetricCard
          label="Today's Focus"
          value={dailyTopic?.category || "Tech"}
          subtext="Interview Spoken Prep"
          icon={MessageSquare}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg("")} className="text-rose-400 hover:text-white ml-4">
            ✕
          </button>
        </div>
      )}

      {/* Mode Switcher & Topic Category Filter */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMode("daily")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              mode === "daily"
                ? "bg-indigo-600 border-indigo-500 text-white"
                : "bg-[#0E1015] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Topic Practice ({allTopics.length || 50})
          </button>
          <button
            onClick={() => setMode("free")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              mode === "free"
                ? "bg-indigo-600 border-indigo-500 text-white"
                : "bg-[#0E1015] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Free Speak / Any Sentence
          </button>
        </div>

        {mode === "daily" && allTopics.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {["all", ...new Set(allTopics.map((t) => t.category))].map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedTopicCategory(cat);
                  if (cat !== "all") {
                    const firstInCat = allTopics.find((t) => t.category === cat);
                    if (firstInCat) setDailyTopic({ ...firstInCat, totalTopics: allTopics.length });
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono whitespace-nowrap border transition-colors ${
                  selectedTopicCategory === cat
                    ? "bg-zinc-100 text-zinc-950 font-semibold border-zinc-100"
                    : "bg-[#0E1015] text-zinc-400 border-white/[0.08] hover:text-zinc-200"
                }`}
              >
                {cat === "all" ? `All (${allTopics.length})` : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Topic Prompt + Input Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          {mode === "daily" ? (
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <Badge variant="accent" size="sm">
                  {dailyTopic?.category || "Daily Topic"}
                </Badge>
                <span className="text-[11px] font-mono text-zinc-500">
                  Prompt #{dailyTopic?.id || 1}
                </span>
              </div>
              <CardTitle className="text-base sm:text-lg text-white">
                {loading ? "Loading today's speaking topic..." : dailyTopic?.topic}
              </CardTitle>
              {(dailyTopic?.hint || dailyTopic?.marathiHint) && (
                <CardDescription className="text-amber-300/90 text-xs">
                  💡 Hint (What to say): {dailyTopic.hint || dailyTopic.marathiHint}
                </CardDescription>
              )}
            </div>
          ) : (
            <div className="flex-1 space-y-2">
              <CardTitle className="text-base text-white">
                Speak or Type Anything You Want to Say
              </CardTitle>
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="Optional topic label (e.g. Daily Standup, Salary Discussion, Project Intro)"
                className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {mode === "daily" && (
            <div className="flex items-center gap-2 shrink-0">
              {dailyTopic?.starterExample && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInputText(dailyTopic.starterExample)}
                  title="Fill example broken English sentence to test"
                >
                  Try Example
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => {
                  if (selectedTopicCategory !== "all" && allTopics.length > 0) {
                    const catTopics = allTopics.filter((t) => t.category === selectedTopicCategory);
                    const curIdx = catTopics.findIndex((t) => t.id === dailyTopic?.id);
                    const nextItem = catTopics[(curIdx + 1) % catTopics.length];
                    if (nextItem) {
                      setDailyTopic({ ...nextItem, totalTopics: allTopics.length });
                      setInputText("");
                      setResult(null);
                      return;
                    }
                  }
                  setTopicOffset((prev) => prev + 1);
                }}
              >
                Next Topic
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent>
          <form onSubmit={handlePolish} className="space-y-3">
            <textarea
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isListening && activeMicTarget === "input"
                  ? "Listening... speak naturally in your own words!"
                  : "Type in your own English or click 'Speak with Mic'... (e.g., User login then token create and backend check)"
              }
              className="w-full bg-[#08090C] border border-white/[0.1] rounded-lg p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant={isListening && activeMicTarget === "input" ? "danger" : "success"}
                size="sm"
                icon={isListening && activeMicTarget === "input" ? MicOff : Mic}
                onClick={() => handleToggleMic("input")}
                className="w-full sm:w-auto"
              >
                {isListening && activeMicTarget === "input"
                  ? "Stop Recording"
                  : "Speak with Mic"}
              </Button>

              <Button
                type="submit"
                variant="indigo"
                size="sm"
                icon={Sparkles}
                disabled={polishing}
                className="w-full sm:w-auto"
              >
                {polishing ? "Polishing..." : "Polish My English"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Polished Comparison Output Card */}
      {result && (
        <Card className="border-indigo-500/30">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="success" size="sm">
                  Polished Result
                </Badge>
                {result.practiceCount > 1 && (
                  <Badge variant="neutral" size="sm">
                    Practiced {result.practiceCount}x
                  </Badge>
                )}
              </div>
              <CardTitle className="mt-1.5 text-base">
                Easy & Correct Spoken English
              </CardTitle>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="h-8 bg-[#08090C] border border-white/[0.1] rounded-md px-2 text-[11px] font-mono text-zinc-300"
              >
                <option value={0.82}>0.82x Slow</option>
                <option value={0.92}>0.92x Clear</option>
                <option value={1.0}>1.0x Normal</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                icon={isSpeaking ? VolumeX : Volume2}
                onClick={() => handleSpeak(result.easyEnglish)}
              >
                {isSpeaking ? "Stop" : "Listen"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                icon={copiedId === "easy" ? Check : Copy}
                onClick={() => handleCopy("easy", result.easyEnglish)}
              >
                {copiedId === "easy" ? "Copied" : "Copy"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Before vs After Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-lg bg-[#08090C] border border-rose-500/20 space-y-1.5">
                <span className="text-[11px] font-mono uppercase text-rose-400">
                  You Said (Original)
                </span>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {result.originalText}
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-emerald-500/[0.05] border border-emerald-500/30 space-y-1.5">
                <span className="text-[11px] font-mono uppercase text-emerald-400 font-semibold">
                  ✓ Easy & Correct English
                </span>
                <p className="text-sm sm:text-base text-white font-medium leading-relaxed">
                  {result.easyEnglish}
                </p>
              </div>
            </div>

            {/* Inline Word-Level Diff View */}
            {result.originalText && result.easyEnglish && (
              <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
                <span className="text-[11px] font-mono uppercase text-cyan-400 block">
                  Word-by-Word Changes (Inline Diff)
                </span>
                <p className="text-xs sm:text-sm leading-relaxed flex flex-wrap gap-x-1.5 gap-y-1">
                  {computeWordDiff(result.originalText, result.easyEnglish).map((tok, i) =>
                    tok.type === "del" ? (
                      <span key={i} className="bg-rose-500/15 text-rose-300 line-through px-1 rounded">
                        {tok.text}
                      </span>
                    ) : tok.type === "add" ? (
                      <span key={i} className="bg-emerald-500/15 text-emerald-300 font-medium px-1 rounded">
                        {tok.text}
                      </span>
                    ) : (
                      <span key={i} className="text-zinc-300">
                        {tok.text}
                      </span>
                    )
                  )}
                </p>
              </div>
            )}

            {/* Slightly Sharper Pro Option */}
            {result.proEnglish && result.proEnglish !== result.easyEnglish && (
              <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-[11px] font-mono uppercase text-indigo-400">
                    Corporate / Senior Alternative
                  </span>
                  <p className="text-xs sm:text-sm text-zinc-200">{result.proEnglish}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={copiedId === "pro" ? Check : Copy}
                  onClick={() => handleCopy("pro", result.proEnglish)}
                  className="shrink-0"
                >
                  {copiedId === "pro" ? "Copied" : "Copy"}
                </Button>
              </div>
            )}

            {/* Mistake Breakdown */}
            <div className="p-4 rounded-lg bg-amber-500/[0.04] border border-amber-500/20 space-y-2.5">
              <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
                💡 What Was Improved (Simple Explanation)
              </div>

              {(result.meaning || result.marathiMeaning) && (
                <p className="text-xs sm:text-sm text-amber-100/90">
                  <strong>Key Takeaway:</strong> {result.meaning || result.marathiMeaning}
                </p>
              )}

              {result.mistakesFixed?.length > 0 && (
                <div className="space-y-2 pt-1">
                  {result.mistakesFixed.map((fix, idx) => (
                    <div
                      key={idx}
                      className="text-xs bg-[#08090C]/70 border border-white/[0.06] rounded-md p-2.5 space-y-1"
                    >
                      {(fix.from || fix.to) && (
                        <div className="flex flex-wrap items-center gap-1.5 font-mono">
                          {fix.from && (
                            <span className="text-rose-300 line-through">{fix.from}</span>
                          )}
                          {fix.from && fix.to && (
                            <ArrowRight size={12} className="text-zinc-500" />
                          )}
                          {fix.to && <span className="text-emerald-300">{fix.to}</span>}
                        </div>
                      )}
                      <p className="text-zinc-300">{fix.reason || fix.reasonMarathi}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Repeat Aloud & Shadowing Drill Verification */}
            <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                    <span>Shadowing & Repeat Aloud Drill</span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    {shadowStage === "listening_ai"
                      ? "Listen carefully to the AI pronunciation..."
                      : shadowStage === "beat"
                      ? `Get ready to speak in ${shadowBeat}...`
                      : shadowStage === "speaking" && isListening
                      ? "Mic is live — repeat the polished sentence now!"
                      : "Hear the sentence, follow the 3-2-1 beat, and match the pronunciation."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="indigo"
                    size="sm"
                    icon={Headphones}
                    disabled={shadowStage === "listening_ai" || shadowStage === "beat"}
                    onClick={handleStartShadowing}
                  >
                    {shadowStage === "beat" ? `Speak in ${shadowBeat}...` : "Shadowing (3s Beat)"}
                  </Button>
                  <Button
                    variant={isListening && activeMicTarget === "repeat" ? "danger" : "secondary"}
                    size="sm"
                    icon={isListening && activeMicTarget === "repeat" ? MicOff : Mic}
                    onClick={() => {
                      setShadowStage("idle");
                      handleToggleMic("repeat");
                    }}
                  >
                    {isListening && activeMicTarget === "repeat"
                      ? "Stop Repeat"
                      : "Repeat with Mic"}
                  </Button>
                </div>
              </div>

              {repeatTranscript && (
                <div className="p-3 rounded-lg bg-[#0E1015] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <span className="text-[10px] font-mono uppercase text-zinc-500">
                      Your Spoken Repeat
                    </span>
                    <p className="text-xs sm:text-sm text-emerald-300 font-mono break-words">
                      "{repeatTranscript}"
                    </p>
                  </div>
                  <ReadinessRing
                    score={computeShadowAccuracy(result.easyEnglish, repeatTranscript)}
                    size={54}
                    label="Match"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved Phrasebook History */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>My Polished Phrasebook ({history.length})</CardTitle>
            <CardDescription>
              Revise your own corrected interview sentences anytime before an interview.
            </CardDescription>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search saved sentences..."
              className="w-full h-8 bg-[#08090C] border border-white/[0.08] rounded-md pl-8 pr-3 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {filteredHistory.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">
              No saved sentences yet. Polish your first sentence above to start building your personal phrasebook!
            </p>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item._id}
                className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                    <Badge variant="neutral" size="sm">
                      {item.topic || "General"}
                    </Badge>
                    <span className="text-[11px] font-mono text-zinc-500">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Volume2}
                      onClick={() => handleSpeak(item.easyEnglish)}
                      title="Listen"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={copiedId === item._id ? Check : Copy}
                      onClick={() => handleCopy(item._id, item.easyEnglish)}
                      title="Copy"
                    />
                    <button
                      onClick={() => handleDeleteEntry(item._id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-zinc-500 line-through">{item.originalText}</p>
                <p className="text-sm text-emerald-300 font-medium">{item.easyEnglish}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EnglishPolisherPage;
