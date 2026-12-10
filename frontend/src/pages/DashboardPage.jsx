import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import {
  BookOpen,
  FileText,
  Plus,
  FolderPlus,
  CheckCircle2,
  Brain,
  RotateCcw,
  BarChart2,
  ChevronRight,
  Upload,
  Mic,
  Briefcase,
  ArrowRight,
  Sparkles,
  Shield,
  CalendarCheck,
  Copy,
  Check,
  Flame,
  PhoneCall,
  Link2,
  Play,
  Terminal,
  ClipboardList,
  Trophy,
  Award,
  Medal,
  Crown
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Modal } from "../components/common/Modal";
import { getDailySprint } from "../services/interviewService";
import { getChallenges } from "../services/challengeService";
import { getDailyPolisherContext } from "../services/englishPolisherService";
import { getCalmDrillPack } from "../services/calmCoachService";
import { getApplyKitData } from "../services/applyKitService";
import { getSavedSelfIntros } from "../services/resumeIntroService";
import { getCodingLabOverview } from "../services/codingLabService";
import { getProfileWithTrophies } from "../services/profileService";
import { useToast } from "../context/ToastContext";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  MetricCard,
  PageHeader,
  ProgressBar
} from "../components/ui";

const formatShortDuration = (sec = 0) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [continueDoc, setContinueDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  const [sprintData, setSprintData] = useState(null);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [englishData, setEnglishData] = useState(null);
  const [calmData, setCalmData] = useState(null);
  const [applyData, setApplyData] = useState(null);
  const [latestIntro, setLatestIntro] = useState(null);
  const [codingLabData, setCodingLabData] = useState(null);
  const [achievementData, setAchievementData] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  // Modal State for Add Subject
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectDesc, setNewSubjectDesc] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState("#6366F1");
  const [newSubjectIcon, setNewSubjectIcon] = useState("BookOpen");
  const [showSubjectModal, setShowSubjectModal] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleCopyQuick = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const results = await Promise.allSettled([
        API.get("/subjects"),
        API.get("/documents"),
        getDailySprint(),
        getChallenges(),
        getDailyPolisherContext(0),
        getCalmDrillPack(),
        getApplyKitData(),
        getSavedSelfIntros(),
        getCodingLabOverview(),
        getProfileWithTrophies()
      ]);

      const [subjRes, docRes, spRes, chRes, engRes, calmRes, appRes, introRes, codingRes, profileRes] = results;

      if (subjRes.status === "fulfilled" && subjRes.value?.data?.success) {
        setSubjects(subjRes.value.data.data || []);
      }

      if (docRes.status === "fulfilled" && docRes.value?.data?.success) {
        const docs = docRes.value.data.data || [];
        setDocuments(docs);
        if (docs.length > 0) {
          const withProgress = docs.filter(
            (d) =>
              (d.progress?.completionPercentage || 0) > 0 ||
              (d.progress?.videoLastPositionSeconds || 0) > 10
          );
          setContinueDoc(withProgress.length > 0 ? withProgress[0] : docs[0]);
        }
      }

      if (spRes.status === "fulfilled" && spRes.value?.success) {
        setSprintData(spRes.value);
      }

      if (chRes.status === "fulfilled" && chRes.value?.success) {
        const list = chRes.value.challenges || [];
        const active =
          list.find((c) => c.status === "active") ||
          list.find((c) => c.status !== "archived") ||
          null;
        setActiveChallenge(active);
      }

      if (engRes.status === "fulfilled" && engRes.value?.success) {
        setEnglishData(engRes.value);
      }

      if (calmRes.status === "fulfilled" && calmRes.value?.success) {
        setCalmData(calmRes.value);
      }

      if (appRes.status === "fulfilled" && appRes.value?.success) {
        setApplyData(appRes.value);
      }

      if (introRes.status === "fulfilled" && introRes.value?.success) {
        const intros = introRes.value.intros || [];
        setLatestIntro(intros[0] || null);
      }

      if (profileRes?.status === "fulfilled" && profileRes.value?.success) {
        const ach = profileRes.value.achievements;
        setAchievementData(ach || null);
        if (Array.isArray(ach?.newlyUnlocked) && ach.newlyUnlocked.length > 0) {
          ach.newlyUnlocked.slice(0, 2).forEach((b) => {
            toast.success(`${b.tier.toUpperCase()} Prize Unlocked: ${b.title}!`);
          });
        }
      }

      if (codingRes.status === "fulfilled" && codingRes.value?.success) {
        setCodingLabData(codingRes.value);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    try {
      const res = await API.post("/subjects", {
        name: newSubjectName,
        description: newSubjectDesc,
        color: newSubjectColor,
        icon: newSubjectIcon
      });
      if (res.data.success) {
        setSubjects([res.data.data, ...subjects]);
        setNewSubjectName("");
        setNewSubjectDesc("");
        setNewSubjectColor("#6366F1");
        setNewSubjectIcon("BookOpen");
        setShowSubjectModal(false);
      }
    } catch (err) {
      console.error("Failed to create subject:", err);
    }
  };

  const colorPresets = [
    { name: "Indigo", hex: "#6366F1" },
    { name: "Emerald", hex: "#10B981" },
    { name: "Violet", hex: "#8B5CF6" },
    { name: "Amber", hex: "#F59E0B" },
    { name: "Rose", hex: "#F43F5E" },
    { name: "Cyan", hex: "#06B6D4" }
  ];

  // Dynamic Weekly Activity Breakdown
  const calculateWeeklyActivity = () => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const daySecs = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };

    documents.forEach((doc) => {
      const spent = doc.progress?.totalTimeSpentSeconds ?? doc.progress?.timeSpentSeconds ?? 0;
      if (spent > 0) {
        const updateDate = new Date(doc.progress?.lastReadAt || doc.updatedAt || doc.createdAt);
        const dayName = days[updateDate.getDay()];
        daySecs[dayName] += spent;
      }
    });

    const orderedDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const maxSecs = Math.max(...Object.values(daySecs), 1);

    return orderedDays.map((day) => {
      const secs = daySecs[day] || 0;
      const hours = (secs / 3600).toFixed(1);
      const height = Math.max(12, Math.round((secs / maxSecs) * 100));
      return { day, hours: secs > 0 ? `${hours}h` : "0h", height };
    });
  };

  const dynamicWeekDays = calculateWeeklyActivity();

  const vault = applyData?.vault || {};
  const quickVaultLinks = [
    { key: "linkedin", label: "LinkedIn", value: vault.linkedinUrl },
    { key: "github", label: "GitHub", value: vault.githubUrl },
    { key: "portfolio", label: "Portfolio", value: vault.portfolioUrl },
    { key: "resume", label: "Resume Link", value: vault.resumeDriveUrl },
    { key: "email", label: "Email", value: vault.email || user?.email }
  ].filter((item) => item.value && String(item.value).trim());

  const calmSessionsCount = calmData?.recentSessions?.length || 0;

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1500px] mx-auto font-sans">
      {/* Top Command Bar */}
      <PageHeader
        breadcrumb="STUDYFLOW // CAREER & STUDY COCKPIT"
        title={`Welcome back, ${user?.name || "Manoj"}`}
        description="Full Stack Workspace • Active Interview, Speaking & Study Tracker"
        actions={
          <>
            <Button
              variant="indigo"
              size="sm"
              icon={Terminal}
              onClick={() => navigate("/coding-lab")}
            >
              Coding Lab
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Mic}
              onClick={() => navigate("/interview")}
            >
              Interview Hub
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Briefcase}
              onClick={() => navigate("/apply-kit")}
            >
              Apply Kit
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={() => setShowSubjectModal(true)}
            >
              Add Track
            </Button>
          </>
        }
      />

      {/* 4 Live Workspace Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <MetricCard
          label="Technical Mastery"
          value={`${sprintData?.stats?.masteredCount || 0} / ${sprintData?.stats?.totalQuestions || 0}`}
          subtext={`${sprintData?.stats?.dueCount || 0} due for review`}
          icon={Brain}
          onClick={() => navigate("/interview/sprint?filter=due")}
        />

        <MetricCard
          label="Speaking & Calm"
          value={`${englishData?.streakDays || 0}d Streak`}
          subtext={`${englishData?.savedCount || 0} polished • ${calmSessionsCount} calm drills`}
          icon={Flame}
          onClick={() => navigate("/english-polisher")}
        />

        <MetricCard
          label="Active Roadmap"
          value={activeChallenge ? `${activeChallenge.progressPercent || 0}%` : "No Plan"}
          subtext={
            activeChallenge
              ? `${activeChallenge.completedTasks || 0}/${activeChallenge.totalTasks || 0} tasks done`
              : "Create your 30-day plan"
          }
          icon={CalendarCheck}
          onClick={() => navigate(activeChallenge ? `/challenge/${activeChallenge._id}` : "/challenge")}
        />

        <MetricCard
          label="Job Readiness"
          value={`${sprintData?.stats?.readinessScore || 0}%`}
          subtext={`${applyData?.savedItems?.length || 0} saved application drafts`}
          icon={Briefcase}
          onClick={() => navigate("/apply-kit")}
        />
      </div>

      {/* Rank & Trophy Cabinet Shelf */}
      {achievementData?.summary && (
        <Card className="border-amber-500/20 bg-gradient-to-r from-[#0E1015] via-[#12131A] to-[#0E1015]">
          <CardContent className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
                <Trophy size={18} />
              </div>
              <div className="min-w-0 space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-white">{achievementData.summary.rank}</span>
                  <Badge variant="accent" size="sm">
                    {achievementData.summary.totalXp} XP
                  </Badge>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {achievementData.summary.unlockedCount}/{achievementData.summary.totalCount} Prizes
                  </span>
                </div>
                <div className="w-full sm:w-64">
                  <ProgressBar value={achievementData.summary.rankProgressPercent || 0} size="xs" variant="accent" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-400/35 text-[11px] font-mono text-cyan-200 inline-flex items-center gap-1">
                <Crown size={12} /> {achievementData.summary.tierCounts?.platinum || 0} Platinum
              </span>
              <span className="px-2.5 py-1 rounded-md bg-yellow-500/10 border border-yellow-400/35 text-[11px] font-mono text-yellow-200 inline-flex items-center gap-1">
                <Trophy size={12} /> {achievementData.summary.tierCounts?.gold || 0} Gold
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-400/10 border border-slate-300/30 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1">
                <Award size={12} /> {achievementData.summary.tierCounts?.silver || 0} Silver
              </span>
              <span className="px-2.5 py-1 rounded-md bg-amber-900/25 border border-amber-600/35 text-[11px] font-mono text-amber-300 inline-flex items-center gap-1">
                <Medal size={12} /> {achievementData.summary.tierCounts?.bronze || 0} Bronze
              </span>
              <Button variant="outline" size="sm" icon={ArrowRight} onClick={() => navigate("/profile")}>
                Profile &amp; Prizes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 1-Click Copy Quick Links Bar (from Apply Kit Vault) */}
      <Card className="border-sky-500/20 bg-[#0E1015]">
        <CardContent className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-sky-400 flex items-center gap-1.5 mr-1">
              <Link2 size={13} />
              <span>1-Click Apply Vault:</span>
            </span>

            {quickVaultLinks.length === 0 ? (
              <Link
                to="/apply-kit"
                className="text-xs text-zinc-400 hover:text-sky-300 underline underline-offset-2"
              >
                Save your LinkedIn, GitHub & Resume links in Apply Kit for instant copy here →
              </Link>
            ) : (
              quickVaultLinks.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleCopyQuick(item.key, item.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer ${
                    copiedKey === item.key
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-[#08090C] border-white/[0.1] text-zinc-200 hover:border-sky-500/40 hover:text-white"
                  }`}
                  title={item.value}
                >
                  {copiedKey === item.key ? <Check size={12} /> : <Copy size={12} className="text-zinc-400" />}
                  <span>{copiedKey === item.key ? `${item.label} Copied` : item.label}</span>
                </button>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              icon={ClipboardList}
              onClick={() => navigate("/apply-kit?tab=tracker")}
            >
              Job Tracker
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={PhoneCall}
              onClick={() => navigate("/apply-kit?tab=incoming")}
            >
              HR Call Scripts
            </Button>
            <Button
              variant="indigo"
              size="sm"
              icon={Sparkles}
              onClick={() => navigate("/apply-kit?tab=writer")}
            >
              Write Cover / Email
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Today's 20-Min Career Routine */}
      <Card>
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold">Today&apos;s Career Routine</CardTitle>
            <CardDescription>Four quick daily steps across speaking, coding, roadmap & confidence</CardDescription>
          </div>
          <Badge variant="neutral" size="sm">Daily 20 Min</Badge>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Step 1: Daily Spoken Topic */}
            <div
              onClick={() => navigate("/english-polisher")}
              className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-cyan-500/40 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-cyan-400">
                  <span>1. ENGLISH WARMUP</span>
                  <Sparkles size={13} />
                </div>
                <p className="text-xs font-medium text-zinc-200 line-clamp-2">
                  {englishData?.dailyTopic?.topic || "Practice explaining one technical concept aloud."}
                </p>
              </div>
              <span className="text-[11px] font-medium text-cyan-300 flex items-center gap-1">
                <span>Practice Speaking</span>
                <ArrowRight size={12} />
              </span>
            </div>

            {/* Step 2: Interview Active Recall */}
            <div
              onClick={() => navigate("/interview/sprint?filter=due")}
              className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-indigo-500/40 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-indigo-400">
                  <span>2. INTERVIEW SPRINT</span>
                  <Mic size={13} />
                </div>
                <p className="text-xs font-medium text-zinc-200 line-clamp-2">
                  {sprintData?.stats?.dueCount
                    ? `${sprintData.stats.dueCount} due Q&As queued for active recall today.`
                    : "Review high-yield MERN technical & HR answers."}
                </p>
              </div>
              <span className="text-[11px] font-medium text-indigo-300 flex items-center gap-1">
                <span>Launch Due-Only Sprint</span>
                <ArrowRight size={12} />
              </span>
            </div>

            {/* Step 3: Roadmap */}
            <div
              onClick={() => navigate(activeChallenge ? `/challenge/${activeChallenge._id}` : "/challenge")}
              className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-amber-500/40 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-amber-400">
                  <span>3. ROADMAP TASK</span>
                  <CalendarCheck size={13} />
                </div>
                <p className="text-xs font-medium text-zinc-200 line-clamp-2">
                  {activeChallenge
                    ? `${activeChallenge.title} (${activeChallenge.progressPercent || 0}% done)`
                    : "Launch your 30-day developer study roadmap."}
                </p>
              </div>
              <span className="text-[11px] font-medium text-amber-300 flex items-center gap-1">
                <span>Open Roadmap</span>
                <ArrowRight size={12} />
              </span>
            </div>

            {/* Step 4: Calm Coach */}
            <div
              onClick={() => navigate("/calm-interview")}
              className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-rose-500/40 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-rose-400">
                  <span>4. PRE-CALL CALM</span>
                  <Shield size={13} />
                </div>
                <p className="text-xs font-medium text-zinc-200 line-clamp-2">
                  60-second breathing reset, rescue lines & freeze drills before calls.
                </p>
              </div>
              <span className="text-[11px] font-medium text-rose-300 flex items-center gap-1">
                <span>Open Calm Coach</span>
                <ArrowRight size={12} />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* DAILY ACTIVE RECALL SPRINT (Top 3 Questions) */}
      {sprintData?.sprintQuestions?.length > 0 && (
        <Card className="border-indigo-500/20 bg-[#0E1015]">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning" size="sm">
                  Daily Active Recall Sprint
                </Badge>
                <span className="text-xs text-zinc-400 font-mono">
                  {sprintData.sprintQuestions.length} Questions Scheduled Today
                </span>
              </div>
              <CardDescription>
                Reinforce technical answers and deepen conceptual recall.
              </CardDescription>
            </div>

            <Button
              variant="indigo"
              size="sm"
              icon={ArrowRight}
              onClick={() => navigate("/interview/sprint?filter=due")}
            >
              Start Due-Only Sprint
            </Button>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {sprintData.sprintQuestions.slice(0, 3).map((q, idx) => (
                <Card
                  key={q.questionId || idx}
                  interactive
                  onClick={() => navigate(`/interview/${q.setId}`)}
                  className="bg-[#08090C] border-white/[0.08] p-3.5 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <Badge variant="accent" size="sm">
                        {q.category || "MERN"}
                      </Badge>
                      <span className="font-mono text-zinc-500">Q#{idx + 1}</span>
                    </div>
                    <h4 className="text-xs font-medium text-zinc-200 line-clamp-2 leading-snug">
                      {q.question}
                    </h4>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-zinc-800/80 text-zinc-400">
                    <span className="font-mono text-[10px] text-zinc-500">Practice Card</span>
                    <ChevronRight size={13} className="text-zinc-400" />
                  </div>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3-Column Lower Section: Roadmap + Activity | Continue & Docs | Self-Intro & Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        {/* Col 1: Active Roadmap Progress + Weekly Activity (4 cols) */}
        <div className="md:col-span-1 lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-2.5 flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <CalendarCheck size={15} className="text-amber-400" />
                  <span>Active Roadmap</span>
                </CardTitle>
                <CardDescription>Live progress from Challenge Tracker</CardDescription>
              </div>
              {activeChallenge && (
                <div className="flex items-center gap-1.5">
                  {(activeChallenge.currentStreakDays || 0) > 0 && (
                    <Badge variant="warning" size="sm">
                      🔥 {activeChallenge.currentStreakDays}d
                    </Badge>
                  )}
                  <Badge variant="accent" size="sm">
                    {activeChallenge.progressPercent || 0}%
                  </Badge>
                </div>
              )}
            </CardHeader>

            <CardContent className="space-y-3">
              {activeChallenge ? (
                <>
                  <div>
                    <div className="text-xs font-medium text-white truncate">
                      {activeChallenge.title}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      {activeChallenge.completedTasks || 0} / {activeChallenge.totalTasks || 0} tasks •{" "}
                      {activeChallenge.durationDays || 30} days
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden border border-white/[0.06]">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, activeChallenge.progressPercent || 0)}%` }}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => navigate(`/challenge/${activeChallenge._id}`)}
                  >
                    Continue Roadmap
                  </Button>
                </>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-zinc-400">
                    No active study challenge yet. Load the 30-day developer roadmap or upload a plan.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => navigate("/challenge")}
                  >
                    Create / Seed Roadmap
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <BarChart2 size={15} className="text-zinc-400" />
                  <span>Weekly Activity</span>
                </CardTitle>
                <CardDescription>Document study hours per day</CardDescription>
              </div>
              <Badge variant="outline" size="sm">7 Days</Badge>
            </CardHeader>

            <CardContent>
              <div className="flex items-end justify-between gap-1.5 sm:gap-2 pt-2 h-36">
                {dynamicWeekDays.map((w, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group min-w-0">
                    <span className="text-[10px] font-mono text-zinc-500 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {w.hours}
                    </span>
                    <div className="w-full bg-zinc-900 rounded-sm overflow-hidden h-24 flex flex-col justify-end p-0.5 border border-zinc-800">
                      <div
                        className="w-full bg-zinc-300 rounded-[2px] transition-all duration-300 group-hover:bg-white"
                        style={{ height: `${w.height}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400">{w.day}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Col 2: Continue Reading + Recent Documents (4 cols) */}
        <Card className="md:col-span-1 lg:col-span-4 flex flex-col justify-between">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileText size={15} className="text-zinc-400" />
                <span>Library & Continue Reading</span>
              </CardTitle>
              <CardDescription>Resume your PDF notes anytime</CardDescription>
            </div>
            <Link to="/library" className="text-xs text-zinc-400 hover:text-zinc-200 font-mono">
              All ({documents.length})
            </Link>
          </CardHeader>

          <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-2.5">
              {continueDoc && (
                <div className="p-3 rounded-lg bg-emerald-500/[0.06] border border-emerald-500/25 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase text-emerald-400">
                    <span>
                      {continueDoc.fileType === "youtube" ? "Continue Watching" : "Continue Reading"}
                    </span>
                    <span>
                      {continueDoc.fileType === "youtube" && (continueDoc.progress?.videoLastPositionSeconds || 0) > 10
                        ? `Resume @ ${formatShortDuration(continueDoc.progress.videoLastPositionSeconds)}`
                        : `${continueDoc.progress?.completionPercentage || 0}% ${
                            continueDoc.fileType === "youtube" ? "watched" : "read"
                          }`}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-white truncate">{continueDoc.title}</div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={continueDoc.fileType === "youtube" ? Play : BookOpen}
                    className="w-full"
                    onClick={() => navigate(`/document/${continueDoc._id}`)}
                  >
                    {continueDoc.fileType === "youtube" ? "Resume Video" : "Resume Document"}
                  </Button>
                </div>
              )}

              {loading ? (
                <p className="text-xs text-zinc-500 py-4 text-center">Loading documents...</p>
              ) : documents.length === 0 ? (
                <div className="p-6 text-center rounded-md bg-zinc-900/40 border border-dashed border-zinc-800 space-y-2">
                  <p className="text-xs text-zinc-400">No documents uploaded yet.</p>
                  <Button variant="outline" size="sm" onClick={() => navigate("/library")}>
                    Upload First Document
                  </Button>
                </div>
              ) : (
                documents.slice(0, 3).map((doc) => (
                  <div
                    key={doc._id}
                    onClick={() => navigate(`/document/${doc._id}`)}
                    className="p-2.5 rounded-md border border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-800/60 hover:border-zinc-700 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-md flex items-center justify-center text-zinc-300 bg-zinc-800 border border-zinc-700/60 shrink-0">
                        <FileText size={14} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-medium text-zinc-200 truncate group-hover:text-white transition-colors">
                          {doc.title}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono mt-0.5">
                          <span>{doc.subjectId?.name || "General"}</span>
                          <span>•</span>
                          <span>{doc.progress?.completionPercentage || 0}% read</span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight size={13} className="text-zinc-500 group-hover:text-zinc-300 transition-colors shrink-0" />
                  </div>
                ))
              )}
            </div>

            <Button
              variant="ghost"
              size="sm"
              icon={Upload}
              className="w-full mt-2"
              onClick={() => navigate("/library")}
            >
              Upload Study Material
            </Button>
          </CardContent>
        </Card>

        {/* Col 3: Self-Intro Snapshot & Workspace Shortcuts (4 cols) */}
        <div className="md:col-span-2 lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-2.5 flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <FileText size={15} className="text-emerald-400" />
                  <span>Resume Self-Intro</span>
                </CardTitle>
                <CardDescription>Quick script & project pitch</CardDescription>
              </div>
              {latestIntro && <Badge variant="success" size="sm">Ready</Badge>}
            </CardHeader>

            <CardContent className="space-y-3">
              {latestIntro ? (
                <>
                  <div>
                    <div className="text-xs font-medium text-white truncate">
                      {latestIntro.title || latestIntro.targetRole || "Saved Resume Kit"}
                    </div>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
                      {latestIntro.scripts?.short30s ||
                        latestIntro.scripts?.standard60s ||
                        "Open Self-Intro Studio to practice your 30s & 60s pitch."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={copiedKey === "intro" ? Check : Copy}
                      className="flex-1 min-w-[120px]"
                      onClick={() =>
                        handleCopyQuick(
                          "intro",
                          latestIntro.scripts?.standard60s || latestIntro.scripts?.short30s || ""
                        )
                      }
                    >
                      {copiedKey === "intro" ? "Copied!" : "Copy 60s Intro"}
                    </Button>
                    <Button
                      variant="indigo"
                      size="sm"
                      className="flex-1"
                      onClick={() => navigate("/self-intro")}
                    >
                      Open Studio
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-zinc-400">
                    Upload your Resume PDF to generate easy 30s/60s self-intros & project explanations.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => navigate("/self-intro")}
                  >
                    Create Self-Intro
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase font-mono tracking-wider text-zinc-400">
                Workspace Shortcuts ({subjects.length} Tracks)
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" icon={FileText} onClick={() => navigate("/self-intro")}>
                Self-Intro
              </Button>
              <Button variant="outline" size="sm" icon={Sparkles} onClick={() => navigate("/english-polisher")}>
                English Coach
              </Button>
              <Button variant="outline" size="sm" icon={Shield} onClick={() => navigate("/calm-interview")}>
                Calm Coach
              </Button>
              <Button variant="outline" size="sm" icon={Briefcase} onClick={() => navigate("/apply-kit")}>
                Apply Kit
              </Button>
              <Button variant="outline" size="sm" icon={FileText} onClick={() => navigate("/resume-builder")}>
                ATS Resume
              </Button>
              <Button variant="outline" size="sm" icon={Terminal} onClick={() => navigate("/coding-lab")}>
                Coding Lab {codingLabData?.stats ? `(${codingLabData.stats.totalSolved}/${codingLabData.stats.totalDrills})` : ""}
              </Button>
              <Button variant="outline" size="sm" icon={Plus} onClick={() => setShowSubjectModal(true)}>
                New Track
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Subject Modal */}
      <Modal
        isOpen={showSubjectModal}
        onClose={() => setShowSubjectModal(false)}
        title="Create Study Track"
        icon={FolderPlus}
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Track Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. System Design, Computer Networks"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3.5 py-2 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Core architectural patterns and scalable services"
              value={newSubjectDesc}
              onChange={(e) => setNewSubjectDesc(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3.5 py-2 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-400"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2">
              Color Accent
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {colorPresets.map((c) => (
                <button
                  type="button"
                  key={c.hex}
                  onClick={() => setNewSubjectColor(c.hex)}
                  className={`w-6 h-6 rounded-full transition-all ${
                    newSubjectColor === c.hex ? "scale-110 ring-2 ring-zinc-300" : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-zinc-800">
            <Button variant="outline" size="sm" onClick={() => setShowSubjectModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Track
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DashboardPage;
