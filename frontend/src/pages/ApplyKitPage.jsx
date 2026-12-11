import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Briefcase,
  Copy,
  Check,
  Edit3,
  Save,
  Sparkles,
  Mail,
  PhoneIncoming,
  PhoneOutgoing,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  ExternalLink,
  Trash2,
  FileText,
  Send,
  Link2,
  CheckCircle2,
  ClipboardList,
  Plus,
  MapPin,
  Calendar,
  Clock,
  Eye,
  AlertTriangle,
  Globe
} from "lucide-react";
import {
  getApplyKitData,
  updateApplyVault,
  generateApplyMaterial,
  deleteSavedApplyItem,
  getJobApplications,
  createJobApplication,
  updateJobApplication,
  deleteJobApplication
} from "../services/applyKitService";
import { getResumes } from "../services/resumeBuilderService";
import { PortalSearchTab } from "../components/PortalSearchTab";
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
  MetricCard,
  PageHeader,
  SegmentedTabs,
  SearchInput,
  Select,
  Input,
  Textarea,
  Modal,
  EmptyState,
  ConfirmModal
} from "../components/ui";

const PLATFORM_OPTIONS = [
  "Career Page (Form)",
  "Career Page → Gmail",
  "Naukri.com",
  "LinkedIn",
  "Indeed",
  "Glassdoor",
  "Wellfound / Internshala",
  "Referral / Direct HR",
  "Other"
];

const JOB_TYPE_OPTIONS = [
  "Full-Time",
  "Part-Time",
  "Internship",
  "Contract / Freelance"
];

const WORK_MODE_OPTIONS = [
  "Onsite",
  "Remote (WFH)",
  "Hybrid"
];

const STATUS_META = {
  applied: { label: "Applied", variant: "neutral" },
  hr_call: { label: "HR Call", variant: "warning" },
  assignment: { label: "Assignment", variant: "accent" },
  interview: { label: "Interview", variant: "accent" },
  offer: { label: "Offer", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" }
};

const getTodayInputDate = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const APPLY_TABS = [
  { id: "tracker", label: "Job Tracker", icon: ClipboardList },
  { id: "portals", label: "Job Search Portals", icon: Globe },
  { id: "vault", label: "Quick Apply Vault", icon: Link2 },
  { id: "writer", label: "Form Q&A, Cover Letter & Email", icon: Sparkles },
  { id: "incoming", label: "Incoming HR Call", icon: PhoneIncoming },
  { id: "outgoing", label: "Follow-Up & Vacancy Calls", icon: PhoneOutgoing }
];

const QUICK_FORM_QUESTIONS = [
  "Why do you want to join our company?",
  "Why are you a good fit for this role?",
  "Describe a challenging project you built recently.",
  "What is your notice period and salary expectation?",
  "What are your strengths and one area you are improving?"
];

const VAULT_FIELDS = [
  { key: "fullName", label: "Full Name", placeholder: "Manoj Chougule" },
  { key: "email", label: "Email Address", placeholder: "manoj@example.com" },
  { key: "phone", label: "Phone Number", placeholder: "+91 98XXXXXXXX" },
  { key: "location", label: "Current City / Location", placeholder: "Pune, Maharashtra" },
  { key: "linkedinUrl", label: "LinkedIn Profile URL", placeholder: "https://linkedin.com/in/...", isUrl: true },
  { key: "githubUrl", label: "GitHub Profile URL", placeholder: "https://github.com/...", isUrl: true },
  { key: "portfolioUrl", label: "Portfolio Website URL", placeholder: "https://yourportfolio.vercel.app", isUrl: true },
  { key: "leetcodeUrl", label: "LeetCode / Coding Profile URL", placeholder: "https://leetcode.com/...", isUrl: true },
  { key: "resumeDriveUrl", label: "Resume Cloud Link (Drive)", placeholder: "https://drive.google.com/...", isUrl: true },
  { key: "degree", label: "Degree / Education", placeholder: "B.Tech in Computer Science" },
  { key: "college", label: "College / University", placeholder: "Your College Name" },
  { key: "graduationYear", label: "Graduation Year", placeholder: "2024" },
  { key: "experienceSummary", label: "Experience Summary", placeholder: "11 Months Junior MERN Developer", fullWidth: true },
  { key: "skillsSummary", label: "Top Technical Skills", placeholder: "JavaScript, React, Node.js, Express, MongoDB, Tailwind CSS, Git", fullWidth: true },
  { key: "projectHighlight", label: "Main Project Highlight", placeholder: "StudyFlow — Full-stack MERN learning & interview workspace", fullWidth: true },
  { key: "currentCtc", label: "Current CTC", placeholder: "e.g. 2.4 LPA or Fresher" },
  { key: "expectedCtc", label: "Expected CTC", placeholder: "e.g. 3.5 – 4.5 LPA or As per standards" },
  { key: "noticePeriod", label: "Notice Period", placeholder: "Immediate Joiner" },
  { key: "relocation", label: "Relocation / Work Mode", placeholder: "Open to relocate / onsite / hybrid" }
];

export const ApplyKitPage = () => {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("tracker");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Job Tracker State
  const [applications, setApplications] = useState([]);
  const [trackerStats, setTrackerStats] = useState(null);
  const [trackerSearch, setTrackerSearch] = useState("");
  const [trackerStatusFilter, setTrackerStatusFilter] = useState("all");
  const [trackerPlatformFilter, setTrackerPlatformFilter] = useState("all");
  const [trackerWorkModeFilter, setTrackerWorkModeFilter] = useState("all");
  const [showAppModal, setShowAppModal] = useState(false);
  const [editingAppId, setEditingAppId] = useState(null);
  const [savingApp, setSavingApp] = useState(false);
  const [viewingApp, setViewingApp] = useState(null);
  const [deleteAppTarget, setDeleteAppTarget] = useState(null);
  const [deletingApp, setDeletingApp] = useState(false);

  const [appForm, setAppForm] = useState({
    companyName: "",
    roleTitle: "Full Stack Developer",
    location: "",
    jobType: "Full-Time",
    workMode: "Onsite",
    experienceRequired: "",
    appliedDate: getTodayInputDate(),
    appliedPlatform: "Career Page (Form)",
    customPlatform: "",
    applicationLinkOrEmail: "",
    status: "applied",
    jobDescriptionRaw: "",
    resumeId: "",
    resumeTitle: "",
    notes: ""
  });
  const [resumeVariants, setResumeVariants] = useState([]);
  const navigate = useNavigate();

  // Vault State
  const [vault, setVault] = useState({});
  const [isEditingVault, setIsEditingVault] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const [hasResumeProfile, setHasResumeProfile] = useState(false);
  const [resumeTitle, setResumeTitle] = useState("");

  // Form Q&A / Cover Letter / Email Generator State
  const [genType, setGenType] = useState("form_answer"); // form_answer | cover_letter | hr_email
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Full Stack Developer");
  const [hrName, setHrName] = useState("Hiring Manager");
  const [formQuestion, setFormQuestion] = useState(QUICK_FORM_QUESTIONS[0]);
  const [jobDescription, setJobDescription] = useState("");
  const [generating, setGenerating] = useState(false);
  const [latestOutput, setLatestOutput] = useState(null);
  const [savedItems, setSavedItems] = useState([]);

  // Call Scripts State
  const [incomingCallSteps, setIncomingCallSteps] = useState([]);
  const [outgoingCallScripts, setOutgoingCallScripts] = useState([]);
  const [activePracticeCardId, setActivePracticeCardId] = useState("");
  const [practiceSpokenText, setPracticeSpokenText] = useState("");
  const [speakingAudioKey, setSpeakingAudioKey] = useState("");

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
    if (live) {
      setPracticeSpokenText(live);
    }
  }, [transcript, interimTranscript]);

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    const paramCompany = searchParams.get("company");
    const paramRole = searchParams.get("role");
    const paramJd = searchParams.get("jd");
    const paramType = searchParams.get("type");

    if (paramTab && ["tracker", "portals", "vault", "writer", "incoming", "outgoing"].includes(paramTab)) {
      setActiveTab(paramTab);
    }
    if (paramCompany) setCompanyName(paramCompany);
    if (paramRole) setRoleTitle(paramRole);
    if (paramJd) setJobDescription(paramJd);
    if (paramType && ["form_answer", "cover_letter", "hr_email"].includes(paramType)) {
      setGenType(paramType);
    }
  }, [searchParams]);

  useEffect(() => {
    loadApplyKit();
    return () => {
      speechEngine.stop();
      stopListening();
    };
  }, []);

  const flashStatus = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const loadApplyKit = async () => {
    try {
      setLoading(true);
      const [kitRes, appsRes, resumesRes] = await Promise.allSettled([
        getApplyKitData(),
        getJobApplications(),
        getResumes()
      ]);

      if (kitRes.status === "fulfilled" && kitRes.value?.success) {
        const res = kitRes.value;
        setVault(res.vault || {});
        setSavedItems(res.savedItems || []);
        setHasResumeProfile(!!res.hasResumeProfile);
        setResumeTitle(res.resumeTitle || "");
        setIncomingCallSteps(res.incomingCallSteps || []);
        setOutgoingCallScripts(res.outgoingCallScripts || []);
        if (res.savedItems?.length > 0) {
          setLatestOutput(res.savedItems[0]);
        }
      }

      if (appsRes.status === "fulfilled" && appsRes.value?.success) {
        setApplications(appsRes.value.applications || []);
        setTrackerStats(appsRes.value.stats || null);
      }

      if (resumesRes.status === "fulfilled" && resumesRes.value?.success) {
        setResumeVariants(resumesRes.value.resumes || []);
      }
    } catch (err) {
      console.error("Failed to load Apply Kit:", err);
      setErrorMsg("Could not load Apply Kit data. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  const refreshApplications = async () => {
    try {
      const res = await getJobApplications();
      if (res?.success) {
        setApplications(res.applications || []);
        setTrackerStats(res.stats || null);
      }
    } catch (err) {
      console.error("Failed to refresh job applications:", err);
    }
  };

  const openNewApplicationModal = (prefill = {}) => {
    const overrides =
      prefill && typeof prefill === "object" && !prefill.nativeEvent ? prefill : {};
    setEditingAppId(null);
    setAppForm({
      companyName: "",
      roleTitle: "Full Stack Developer",
      location: "",
      jobType: "Full-Time",
      workMode: "Onsite",
      experienceRequired: "",
      appliedDate: getTodayInputDate(),
      appliedPlatform: "Career Page (Form)",
      customPlatform: "",
      applicationLinkOrEmail: "",
      status: "applied",
      jobDescriptionRaw: "",
      resumeId: resumeVariants[0]?._id || "",
      resumeTitle: resumeVariants[0]?.title || "",
      notes: "",
      ...overrides
    });
    setShowAppModal(true);
  };

  const openEditApplicationModal = (app) => {
    const dt = app.appliedDate ? new Date(app.appliedDate) : new Date();
    const dateStr = Number.isNaN(dt.getTime()) ? getTodayInputDate() : dt.toISOString().slice(0, 10);
    setEditingAppId(app._id);
    setAppForm({
      companyName: app.companyName || "",
      roleTitle: app.roleTitle || "Full Stack Developer",
      location: app.location || "",
      jobType: app.jobType || "Full-Time",
      workMode: app.workMode || "Onsite",
      experienceRequired: app.experienceRequired || "",
      appliedDate: dateStr,
      appliedPlatform: app.appliedPlatform || "Career Page (Form)",
      customPlatform: app.customPlatform || "",
      applicationLinkOrEmail: app.applicationLinkOrEmail || "",
      status: app.status || "applied",
      jobDescriptionRaw: app.jobDescriptionRaw || "",
      resumeId: app.resumeId || "",
      resumeTitle: app.resumeTitle || "",
      notes: app.notes || ""
    });
    setShowAppModal(true);
  };

  const handleSaveApplication = async (e) => {
    e.preventDefault();
    if (!appForm.companyName.trim()) {
      setErrorMsg("Please enter the Company Name.");
      return;
    }

    try {
      setSavingApp(true);
      setErrorMsg("");
      if (editingAppId) {
        const res = await updateJobApplication(editingAppId, appForm);
        if (res?.success) {
          flashStatus(res.message || "Application updated!");
          setShowAppModal(false);
          await refreshApplications();
        }
      } else {
        const res = await createJobApplication(appForm);
        if (res?.success) {
          flashStatus(res.message || "Application logged!");
          setShowAppModal(false);
          await refreshApplications();
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not save job application.");
    } finally {
      setSavingApp(false);
    }
  };

  const handleQuickStatusChange = async (appId, newStatus) => {
    try {
      const res = await updateJobApplication(appId, { status: newStatus });
      if (res?.success && res.application) {
        setApplications((prev) => prev.map((a) => (a._id === appId ? res.application : a)));
        if (viewingApp?._id === appId) setViewingApp(res.application);
        refreshApplications();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not update status.");
    }
  };

  const confirmDeleteApplication = async () => {
    if (!deleteAppTarget) return;
    try {
      setDeletingApp(true);
      await deleteJobApplication(deleteAppTarget._id);
      if (viewingApp?._id === deleteAppTarget._id) setViewingApp(null);
      setDeleteAppTarget(null);
      flashStatus("Application removed from tracker.");
      await refreshApplications();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not delete application.");
    } finally {
      setDeletingApp(false);
    }
  };

  const handleUseAppInWriter = (app, targetType = "hr_email") => {
    setCompanyName(app.companyName || "");
    setRoleTitle(app.roleTitle || "Full Stack Developer");
    setJobDescription(app.jobDescriptionRaw || "");
    setGenType(targetType);
    setViewingApp(null);
    setActiveTab("writer");
  };

  const handleCopy = (key, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const handleCopyFullBlock = () => {
    const lines = [
      vault.fullName ? `Name: ${vault.fullName}` : "",
      vault.email ? `Email: ${vault.email}` : "",
      vault.phone ? `Phone: ${vault.phone}` : "",
      vault.location ? `Location: ${vault.location}` : "",
      vault.linkedinUrl ? `LinkedIn: ${vault.linkedinUrl}` : "",
      vault.githubUrl ? `GitHub: ${vault.githubUrl}` : "",
      vault.portfolioUrl ? `Portfolio: ${vault.portfolioUrl}` : "",
      vault.experienceSummary ? `Experience: ${vault.experienceSummary}` : "",
      vault.skillsSummary ? `Skills: ${vault.skillsSummary}` : "",
      vault.noticePeriod ? `Notice Period: ${vault.noticePeriod}` : ""
    ].filter(Boolean);
    handleCopy("full-block", lines.join("\n"));
  };

  const handleSaveVault = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      setSavingVault(true);
      const res = await updateApplyVault(vault);
      if (res?.success) {
        setVault(res.vault || vault);
        if (res.incomingCallSteps) setIncomingCallSteps(res.incomingCallSteps);
        if (res.outgoingCallScripts) setOutgoingCallScripts(res.outgoingCallScripts);
        setIsEditingVault(false);
        flashStatus("Quick Apply Vault saved! Ready for 1-click copy.");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Failed to save vault.");
    } finally {
      setSavingVault(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (genType === "form_answer" && !formQuestion.trim()) {
      setErrorMsg("Please enter or select a form question.");
      return;
    }

    try {
      setGenerating(true);
      const res = await generateApplyMaterial({
        type: genType,
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim() || "Full Stack Developer",
        hrName: hrName.trim() || "Hiring Manager",
        formQuestion: formQuestion.trim(),
        jobDescription: jobDescription.trim()
      });

      if (res?.success && res.item) {
        setLatestOutput(res.item);
        setSavedItems(res.savedItems || [res.item, ...savedItems]);
        flashStatus("Ready-to-paste text generated!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not generate output.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteSavedItem = async (id) => {
    try {
      const res = await deleteSavedApplyItem(id);
      if (res?.success) {
        setSavedItems(res.savedItems || []);
        if (latestOutput?._id === id) {
          setLatestOutput(res.savedItems?.[0] || null);
        }
      }
    } catch (err) {
      console.error("Delete item error:", err);
    }
  };

  const handlePlayAudio = (key, text) => {
    if (speakingAudioKey === key) {
      speechEngine.stop();
      setSpeakingAudioKey("");
      return;
    }
    if (!text) return;
    speechEngine.stop();
    stopListening();
    setSpeakingAudioKey(key);
    speechEngine.speak(text, {
      rate: 0.94,
      onStart: () => setSpeakingAudioKey(key),
      onEnd: () => setSpeakingAudioKey(""),
      onError: () => setSpeakingAudioKey("")
    });
  };

  const handleToggleCallMic = (cardId) => {
    if (isListening && activePracticeCardId === cardId) {
      stopListening();
      return;
    }
    speechEngine.stop();
    setSpeakingAudioKey("");
    resetTranscript();
    setPracticeSpokenText("");
    setActivePracticeCardId(cardId);
    startListening();
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-53px)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-zinc-400">Loading Job Apply & HR Call Studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-sans">
      <PageHeader
        breadcrumb={
          activeTab === "tracker"
            ? "STUDYFLOW // JOB APPLICATION TRACKER"
            : activeTab === "portals"
            ? "STUDYFLOW // TRUSTED JOB PORTALS"
            : "STUDYFLOW // JOB APPLY & HR CALL STUDIO"
        }
        title={
          activeTab === "tracker"
            ? "Job Application Tracker"
            : activeTab === "portals"
            ? "Trusted Job Portal Search"
            : "Apply Kit & HR Call Coach"
        }
        description={
          activeTab === "tracker"
            ? "Log every job application across portals, paste the raw JD once, and compare interview callbacks per Resume clone."
            : activeTab === "portals"
            ? "Select trusted portals, set role, location, job/internship type & freshness once to launch pre-filtered job feeds in 1 click."
            : "Copy saved profile links in 1 click, draft tailored emails & form answers, and practice incoming or follow-up HR calls."
        }
        badge={hasResumeProfile ? `Linked: ${resumeTitle}` : "Career OS"}
      />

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

      <div className="overflow-x-auto pb-1">
        <SegmentedTabs
          tabs={APPLY_TABS.map((t) =>
            t.id === "tracker" ? { ...t, count: applications.length } : t
          )}
          activeTab={activeTab}
          onChange={(nextTab) => {
            speechEngine.stop();
            stopListening();
            setSpeakingAudioKey("");
            setActiveTab(nextTab);
          }}
        />
      </div>

      {/* =====================================================================
          TAB 0: JOB APPLICATION TRACKER (SINGLE RAW JD PASTE + PLATFORMS)
         ===================================================================== */}
      {activeTab === "tracker" && (
        <div className="space-y-5">
          {/* Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <MetricCard
              label="Total Applied"
              value={trackerStats?.totalApplied || applications.length}
              subtext={`${trackerStats?.thisWeekCount || 0} in last 7 days`}
              icon={Briefcase}
            />
            <MetricCard
              label="Applied Today"
              value={trackerStats?.todayCount || 0}
              subtext="Daily job application log"
              icon={Calendar}
            />
            <MetricCard
              label="HR Calls"
              value={trackerStats?.hrCallCount || 0}
              subtext="Callbacks & screenings"
              icon={PhoneIncoming}
            />
            <MetricCard
              label="Interviews / Tasks"
              value={trackerStats?.interviewCount || 0}
              subtext="Active rounds"
              icon={CheckCircle2}
            />
          </div>

          {/* Platform Breakdown Strip */}
          {trackerStats?.platformCounts && Object.keys(trackerStats.platformCounts).length > 0 && (
            <Card className="bg-[#0E1015]">
              <CardContent className="py-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mr-1">
                  Applied Via:
                </span>
                <button
                  type="button"
                  onClick={() => setTrackerPlatformFilter("all")}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                    trackerPlatformFilter === "all"
                      ? "bg-indigo-600/20 border-indigo-500/40 text-indigo-300"
                      : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  All ({applications.length})
                </button>
                {Object.entries(trackerStats.platformCounts).map(([plat, count]) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() =>
                      setTrackerPlatformFilter(trackerPlatformFilter === plat ? "all" : plat)
                    }
                    className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                      trackerPlatformFilter === plat
                        ? "bg-indigo-600/20 border-indigo-500/40 text-indigo-300"
                        : "bg-[#08090C] border-white/[0.08] text-zinc-300 hover:border-white/[0.2]"
                    }`}
                  >
                    {plat}: {count}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Resume Variant Shortlist Performance Strip */}
          {trackerStats?.resumeStats?.length > 0 && (
            <Card className="bg-[#0E1015]">
              <CardContent className="py-2.5 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mr-1">
                  Resume Shortlist Rate:
                </span>
                {trackerStats.resumeStats.map((rs) => (
                  <span
                    key={String(rs.resumeId || rs.title)}
                    className="px-2.5 py-1 rounded-md text-xs font-mono bg-[#08090C] border border-white/[0.08] text-zinc-200"
                  >
                    {rs.title}: {rs.applied} applied •{" "}
                    <span className={rs.shortlistRate > 0 ? "text-emerald-400" : "text-zinc-400"}>
                      {rs.shortlistRate}% callback
                    </span>
                  </span>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Command & Filter Bar */}
          <div className="bg-[#0E1015] p-3 rounded-lg border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="w-full sm:w-72">
                <SearchInput
                  value={trackerSearch}
                  onChange={(e) => setTrackerSearch(e.target.value)}
                  onClear={() => setTrackerSearch("")}
                  placeholder="Search company, role, skill or JD..."
                />
              </div>

              <div className="w-full sm:w-44">
                <Select
                  value={trackerPlatformFilter}
                  onChange={(e) => setTrackerPlatformFilter(e.target.value)}
                  options={[
                    { value: "all", label: "All Platforms / Ways" },
                    ...PLATFORM_OPTIONS.map((p) => ({ value: p, label: p }))
                  ]}
                />
              </div>

              <div className="w-full sm:w-40">
                <Select
                  value={trackerWorkModeFilter}
                  onChange={(e) => setTrackerWorkModeFilter(e.target.value)}
                  options={[
                    { value: "all", label: "All Work Modes" },
                    ...WORK_MODE_OPTIONS.map((w) => ({ value: w, label: w }))
                  ]}
                />
              </div>

              <div className="w-full sm:w-36">
                <Select
                  value={trackerStatusFilter}
                  onChange={(e) => setTrackerStatusFilter(e.target.value)}
                  options={[
                    { value: "all", label: "All Statuses" },
                    { value: "applied", label: "Applied" },
                    { value: "hr_call", label: "HR Call" },
                    { value: "assignment", label: "Assignment" },
                    { value: "interview", label: "Interview" },
                    { value: "offer", label: "Offer" },
                    { value: "rejected", label: "Rejected" }
                  ]}
                />
              </div>
            </div>

            <Button variant="indigo" size="sm" icon={Plus} onClick={() => openNewApplicationModal()}>
              Log Job Application
            </Button>
          </div>

          {/* Applications List */}
          {(() => {
            const q = trackerSearch.trim().toLowerCase();
            const filteredApps = applications.filter((app) => {
              if (trackerStatusFilter !== "all" && app.status !== trackerStatusFilter) return false;
              if (trackerWorkModeFilter !== "all" && (app.workMode || "Onsite") !== trackerWorkModeFilter) {
                return false;
              }
              const effectivePlat =
                app.appliedPlatform === "Other" && app.customPlatform
                  ? app.customPlatform
                  : app.appliedPlatform;
              if (
                trackerPlatformFilter !== "all" &&
                app.appliedPlatform !== trackerPlatformFilter &&
                effectivePlat !== trackerPlatformFilter
              ) {
                return false;
              }
              if (q) {
                const hay = `${app.companyName} ${app.roleTitle} ${app.location} ${app.jobType || ""} ${app.workMode || ""} ${app.experienceRequired} ${effectivePlat} ${app.jobDescriptionRaw} ${(app.detectedSkills || []).join(" ")}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            if (filteredApps.length === 0) {
              return (
                <EmptyState
                  icon={ClipboardList}
                  title={applications.length === 0 ? "No job applications logged yet" : "No applications match your filter"}
                  description={
                    applications.length === 0
                      ? "Save every job you apply to (Career Page, Gmail, Naukri, Indeed, Glassdoor) with 1-click raw Job Description paste."
                      : "Try clearing search or platform filters."
                  }
                  actionLabel={applications.length === 0 ? "Log First Application" : "Clear Filters"}
                  actionIcon={Plus}
                  onAction={() => {
                    if (applications.length === 0) {
                      openNewApplicationModal();
                    } else {
                      setTrackerSearch("");
                      setTrackerPlatformFilter("all");
                      setTrackerWorkModeFilter("all");
                      setTrackerStatusFilter("all");
                    }
                  }}
                />
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredApps.map((app) => {
                  const statusInfo = STATUS_META[app.status] || STATUS_META.applied;
                  const viaLabel =
                    app.appliedPlatform === "Other" && app.customPlatform
                      ? app.customPlatform
                      : app.appliedPlatform;
                  const formattedDate = app.appliedDate
                    ? new Date(app.appliedDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                      })
                    : "";

                  return (
                    <Card key={app._id} className="p-4 flex flex-col justify-between gap-3 bg-[#0E1015]">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                                {app.companyName}
                              </h3>
                              <Badge variant="accent" size="sm">
                                {viaLabel}
                              </Badge>
                              {app.workMode && (
                                <Badge
                                  variant={app.workMode === "Remote (WFH)" ? "success" : app.workMode === "Hybrid" ? "warning" : "neutral"}
                                  size="sm"
                                >
                                  {app.workMode}
                                </Badge>
                              )}
                              {app.jobType && (
                                <Badge variant="outline" size="sm">
                                  {app.jobType}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs font-medium text-indigo-300 mt-0.5 truncate">
                              {app.roleTitle}
                            </p>
                          </div>

                          <select
                            value={app.status}
                            onChange={(e) => handleQuickStatusChange(app._id, e.target.value)}
                            className="bg-[#08090C] border border-white/[0.12] rounded px-2 py-1 text-[11px] font-mono text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer shrink-0"
                            title="Update application status"
                          >
                            <option value="applied">Applied</option>
                            <option value="hr_call">HR Call</option>
                            <option value="assignment">Assignment</option>
                            <option value="interview">Interview</option>
                            <option value="offer">Offer</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-400">
                          {app.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={11} className="text-zinc-500" />
                              {app.location}
                            </span>
                          )}
                          {app.experienceRequired && (
                            <span className="flex items-center gap-1">
                              <Clock size={11} className="text-zinc-500" />
                              Exp: {app.experienceRequired}
                            </span>
                          )}
                          {formattedDate && (
                            <span className="flex items-center gap-1">
                              <Calendar size={11} className="text-zinc-500" />
                              {formattedDate}
                            </span>
                          )}
                          {app.resumeTitle && (
                            <span className="flex items-center gap-1 text-indigo-300">
                              <FileText size={11} className="text-indigo-400" />
                              {app.resumeTitle}
                            </span>
                          )}
                        </div>

                        {app.detectedSkills?.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {app.detectedSkills.slice(0, 6).map((sk) => (
                              <span
                                key={sk}
                                className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[10px] font-mono text-zinc-300"
                              >
                                {sk}
                              </span>
                            ))}
                            {app.detectedSkills.length > 6 && (
                              <span className="text-[10px] font-mono text-zinc-500 px-1">
                                +{app.detectedSkills.length - 6}
                              </span>
                            )}
                          </div>
                        )}

                        {app.jobDescriptionRaw ? (
                          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed bg-[#08090C] p-2.5 rounded border border-white/[0.06]">
                            {app.jobDescriptionRaw}
                          </p>
                        ) : (
                          <p className="text-[11px] text-zinc-600 italic">No job description pasted.</p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Eye}
                            onClick={() => setViewingApp(app)}
                          >
                            View JD
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Sparkles}
                            onClick={() => handleUseAppInWriter(app, "hr_email")}
                          >
                            Follow-Up
                          </Button>
                          {app.jobDescriptionRaw && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={FileText}
                              onClick={() => navigate(`/resume-builder?tailorJobId=${app._id}`)}
                            >
                              Tailor Resume
                            </Button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Badge variant={statusInfo.variant} size="sm">
                            {statusInfo.label}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Edit3}
                            onClick={() => openEditApplicationModal(app)}
                            className="h-7 w-7 p-0 text-zinc-400 hover:text-white"
                            title="Edit application"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Trash2}
                            onClick={() => setDeleteAppTarget(app)}
                            className="h-7 w-7 p-0 text-zinc-500 hover:text-rose-400"
                            title="Delete application"
                          />
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          TAB 0.5: TRUSTED JOB PORTALS FILTERED LINK BUILDER
         ===================================================================== */}
      {activeTab === "portals" && (
        <PortalSearchTab
          jobTypeOptions={JOB_TYPE_OPTIONS}
          onCopy={handleCopy}
          copiedKey={copiedKey}
          onLogAppliedJob={(prefill) => openNewApplicationModal(prefill)}
          flashStatus={flashStatus}
        />
      )}

      {/* =====================================================================
          TAB 1: QUICK APPLY VAULT (1-CLICK COPY ALL LINKS & PROFILE)
         ===================================================================== */}
      {activeTab === "vault" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Link2 size={16} className="text-indigo-400" />
                <span>Quick Apply Copy-Paste Vault</span>
              </CardTitle>
              <CardDescription>
                Save your LinkedIn, GitHub, Portfolio, CTC, and Notice Period once — then copy any field in 1 click while filling forms on LinkedIn, Naukri, Indeed, or Company Career pages.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isEditingVault && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={copiedKey === "full-block" ? Check : Copy}
                  onClick={handleCopyFullBlock}
                >
                  {copiedKey === "full-block" ? "Copied Block" : "Copy All"}
                </Button>
              )}
              <Button
                variant={isEditingVault ? "secondary" : "indigo"}
                size="sm"
                icon={isEditingVault ? Check : Edit3}
                onClick={() => setIsEditingVault((prev) => !prev)}
              >
                {isEditingVault ? "Cancel Edit" : "Edit Details"}
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {isEditingVault ? (
              <form onSubmit={handleSaveVault} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {VAULT_FIELDS.map((field) => (
                    <div key={field.key} className={field.fullWidth ? "sm:col-span-2" : ""}>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        value={vault[field.key] || ""}
                        onChange={(e) =>
                          setVault((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditingVault(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="indigo" size="sm" icon={Save} disabled={savingVault}>
                    {savingVault ? "Saving..." : "Save Quick Apply Vault"}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {VAULT_FIELDS.map((field) => {
                  const val = vault[field.key] || "";
                  return (
                    <div
                      key={field.key}
                      className={`p-3 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-center justify-between gap-3 ${
                        field.fullWidth ? "md:col-span-2" : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                          {field.label}
                        </span>
                        <p
                          className={`text-xs sm:text-sm truncate mt-0.5 ${
                            val ? "text-zinc-100 font-medium" : "text-zinc-600 italic"
                          }`}
                          title={val}
                        >
                          {val || `Not added yet — click Edit Details`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {field.isUrl && val && (
                          <a
                            href={val.startsWith("http") ? val : `https://${val}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]"
                            title="Open link"
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                        <Button
                          variant={copiedKey === field.key ? "success" : "outline"}
                          size="sm"
                          icon={copiedKey === field.key ? Check : Copy}
                          disabled={!val}
                          onClick={() => handleCopy(field.key, val)}
                        >
                          {copiedKey === field.key ? "Copied" : "Copy"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* =====================================================================
          TAB 2: FORM QUESTION ANSWER, COVER LETTER & HR EMAIL WRITER
         ===================================================================== */}
      {activeTab === "writer" && (
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-400" />
                <span>Job Form Answer, Cover Letter & Cold Email Writer</span>
              </CardTitle>
              <CardDescription>
                Uses your saved Resume & Quick Apply Vault to write simple, clear, professional English answers ready to paste into Career pages, Naukri, Indeed, or Gmail.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Type Selector */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "form_answer", label: "Form Question Answer", icon: FileText },
                  { id: "cover_letter", label: "Cover Letter", icon: Briefcase },
                  { id: "hr_email", label: "Direct HR Email", icon: Mail }
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGenType(t.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                        genType === t.id
                          ? "bg-indigo-600 border-indigo-500 text-white"
                          : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <Icon size={13} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleGenerate} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. TCS, Razorpay, Zoho"
                      className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                      Target Role
                    </label>
                    <input
                      type="text"
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      placeholder="e.g. Junior MERN Developer"
                      className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                      HR / Recipient Name
                    </label>
                    <input
                      type="text"
                      value={hrName}
                      onChange={(e) => setHrName(e.target.value)}
                      placeholder="Hiring Manager or Priya"
                      className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {genType === "form_answer" && (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-mono uppercase text-zinc-400">
                      Form Question (Pick a common question or paste from the job portal)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_FORM_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setFormQuestion(q)}
                          className={`px-2.5 py-1 rounded text-[11px] text-left border transition-colors ${
                            formQuestion === q
                              ? "bg-zinc-100 text-zinc-950 font-semibold border-zinc-100"
                              : "bg-[#08090C] text-zinc-400 border-white/[0.08] hover:text-zinc-200"
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={formQuestion}
                      onChange={(e) => setFormQuestion(e.target.value)}
                      placeholder="Paste exact question from company career form..."
                      className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded-md px-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                    Job Description / Key Requirements (Optional — helps tailor better)
                  </label>
                  <textarea
                    rows={3}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Optional: Paste job requirements from LinkedIn / Naukri / Glassdoor..."
                    className="w-full bg-[#08090C] border border-white/[0.1] rounded-md p-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <Button type="submit" variant="indigo" size="sm" icon={Sparkles} disabled={generating}>
                  {generating ? "Generating..." : "Generate Ready-to-Paste Answer"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Latest Generated Output */}
          {latestOutput && (
            <Card className="border-indigo-500/30">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success" size="sm">
                      {latestOutput.type === "cover_letter"
                        ? "Cover Letter"
                        : latestOutput.type === "hr_email"
                        ? "HR Email"
                        : "Form Answer"}
                    </Badge>
                    {latestOutput.companyName && (
                      <Badge variant="neutral" size="sm">
                        {latestOutput.companyName}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="mt-1.5 text-sm sm:text-base">
                    {latestOutput.promptOrQuestion}
                  </CardTitle>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {latestOutput.type === "hr_email" && (
                    <a
                      href={`mailto:?subject=${encodeURIComponent(
                        latestOutput.subjectLine || ""
                      )}&body=${encodeURIComponent(latestOutput.primaryOutput || "")}`}
                      className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Send size={12} /> Open in Mail App
                    </a>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    icon={copiedKey === "primary-out" ? Check : Copy}
                    onClick={() => handleCopy("primary-out", latestOutput.primaryOutput)}
                  >
                    {copiedKey === "primary-out" ? "Copied" : "Copy Main"}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {latestOutput.subjectLine && (
                  <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-zinc-200 truncate min-w-0 flex-1">
                      <span className="text-zinc-500 font-mono mr-2">SUBJECT:</span>
                      <strong>{latestOutput.subjectLine}</strong>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={copiedKey === "subj-out" ? Check : Copy}
                      onClick={() => handleCopy("subj-out", latestOutput.subjectLine)}
                      className="shrink-0"
                    >
                      Copy Subject
                    </Button>
                  </div>
                )}

                <div className="p-4 rounded-lg bg-[#08090C] border border-white/[0.08] text-sm text-zinc-100 leading-relaxed whitespace-pre-wrap">
                  {latestOutput.primaryOutput}
                </div>

                {latestOutput.shortOutput && (
                  <div className="p-3 rounded-lg bg-emerald-500/[0.04] border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase text-emerald-400">
                        Short Version (For Character-Limited Form Boxes)
                      </span>
                      <p className="text-xs sm:text-sm text-zinc-200">{latestOutput.shortOutput}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={copiedKey === "short-out" ? Check : Copy}
                      onClick={() => handleCopy("short-out", latestOutput.shortOutput)}
                      className="shrink-0"
                    >
                      Copy Short
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Saved History */}
          {savedItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Recent Saved Answers, Cover Letters & Emails ({savedItems.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {savedItems.map((item) => (
                  <div
                    key={item._id}
                    className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-start justify-between gap-3"
                  >
                    <div
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => setLatestOutput(item)}
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="neutral" size="sm">
                          {item.type}
                        </Badge>
                        {item.companyName && (
                          <span className="text-xs font-semibold text-indigo-300">
                            {item.companyName}
                          </span>
                        )}
                        <span className="text-xs text-zinc-400 truncate">
                          {item.promptOrQuestion}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 line-clamp-2 mt-1">
                        {item.primaryOutput}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={copiedKey === item._id ? Check : Copy}
                        onClick={() => handleCopy(item._id, item.primaryOutput)}
                      />
                      <button
                        onClick={() => handleDeleteSavedItem(item._id)}
                        className="p-1.5 text-zinc-500 hover:text-rose-400"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 3: INCOMING HR SCREENING CALL PRACTICE
         ===================================================================== */}
      {activeTab === "incoming" && (
        <div className="space-y-4">
          <Card className="border-indigo-500/20">
            <CardContent className="pt-4 text-xs sm:text-sm text-zinc-300">
              Practice every step of an unexpected HR screening call after you apply. Listen to what HR asks, check the simple confident answer, and speak aloud using your Mic!
            </CardContent>
          </Card>

          {incomingCallSteps.map((step) => {
            const isMicActiveHere = isListening && activePracticeCardId === step.id;
            return (
              <Card key={step.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="accent" size="sm">
                      Step {step.stepNumber}
                    </Badge>
                    <CardTitle>{step.stage}</CardTitle>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={speakingAudioKey === `ask-${step.id}` ? VolumeX : Volume2}
                      onClick={() => handlePlayAudio(`ask-${step.id}`, step.hrAsks)}
                    >
                      Hear HR Ask
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={speakingAudioKey === `reply-${step.id}` ? VolumeX : Volume2}
                      onClick={() => handlePlayAudio(`reply-${step.id}`, step.easyReply)}
                    >
                      Hear Reply
                    </Button>
                    <Button
                      variant={isMicActiveHere ? "danger" : "success"}
                      size="sm"
                      icon={isMicActiveHere ? MicOff : Mic}
                      onClick={() => handleToggleCallMic(step.id)}
                    >
                      {isMicActiveHere ? "Stop Mic" : "Practice Reply"}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.06] text-xs sm:text-sm text-indigo-200">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                      HR / Recruiter Asks:
                    </span>
                    "{step.hrAsks}"
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-500/[0.05] border border-emerald-500/25 text-xs sm:text-sm text-zinc-100 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 block mb-0.5">
                        Easy & Confident Reply:
                      </span>
                      "{step.easyReply}"
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={copiedKey === step.id ? Check : Copy}
                      onClick={() => handleCopy(step.id, step.easyReply)}
                      className="shrink-0"
                    />
                  </div>

                  {step.altReply && (
                    <div className="p-2.5 rounded-lg bg-[#08090C] border border-white/[0.06] text-xs text-zinc-300">
                      <strong className="text-zinc-400">Alternative Option:</strong> "{step.altReply}"
                    </div>
                  )}

                  {activePracticeCardId === step.id && practiceSpokenText && (
                    <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-xs text-indigo-200 font-mono">
                      Your spoken practice: "{practiceSpokenText}"
                    </div>
                  )}

                  <p className="text-xs text-amber-300/90">💡 Tip: {step.tip}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          TAB 4: OUTGOING FOLLOW-UP & VACANCY INQUIRY CALL SCRIPTS
         ===================================================================== */}
      {activeTab === "outgoing" && (
        <div className="space-y-4">
          <Card className="border-indigo-500/20">
            <CardContent className="pt-4 text-xs sm:text-sm text-zinc-300">
              Calling HR to follow up on an application or ask if developer vacancies are open? Use these polite, natural scripts and practice speaking them once before dialing.
            </CardContent>
          </Card>

          {outgoingCallScripts.map((item) => {
            const isMicActiveHere = isListening && activePracticeCardId === item.id;
            return (
              <Card key={item.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Badge variant="accent" size="sm">
                      {item.category}
                    </Badge>
                    <CardTitle className="mt-1.5">{item.title}</CardTitle>
                    <CardDescription>{item.whenToUse}</CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={speakingAudioKey === `out-${item.id}` ? VolumeX : Volume2}
                      onClick={() => handlePlayAudio(`out-${item.id}`, item.script)}
                    >
                      {speakingAudioKey === `out-${item.id}` ? "Stop" : "Listen"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={copiedKey === item.id ? Check : Copy}
                      onClick={() => handleCopy(item.id, item.script)}
                    >
                      {copiedKey === item.id ? "Copied" : "Copy"}
                    </Button>
                    <Button
                      variant={isMicActiveHere ? "danger" : "success"}
                      size="sm"
                      icon={isMicActiveHere ? MicOff : Mic}
                      onClick={() => handleToggleCallMic(item.id)}
                    >
                      {isMicActiveHere ? "Stop Mic" : "Practice Call"}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="p-4 rounded-lg bg-[#08090C] border border-white/[0.08] text-xs sm:text-sm text-zinc-100 leading-relaxed whitespace-pre-wrap">
                    {item.script}
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-500/[0.04] border border-emerald-500/20 text-xs text-emerald-200">
                    <strong>If HR says "No openings right now" or is busy:</strong> "{item.ifBusyOrNoUpdate}"
                  </div>

                  {activePracticeCardId === item.id && practiceSpokenText && (
                    <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-xs text-indigo-200 font-mono">
                      Your spoken practice: "{practiceSpokenText}"
                    </div>
                  )}

                  <p className="text-xs text-amber-300/90">💡 Tip: {item.tip}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      {/* =====================================================================
          LOG / EDIT JOB APPLICATION MODAL (SINGLE RAW JD PASTE)
         ===================================================================== */}
      <Modal
        isOpen={showAppModal}
        onClose={() => {
          setShowAppModal(false);
          setErrorMsg("");
        }}
        title={editingAppId ? "Edit Job Application" : "Log New Job Application"}
        icon={ClipboardList}
        description="Save where & when you applied plus paste the entire Job Description into one box."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveApplication} className="space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}
          {!editingAppId &&
            appForm.companyName.trim().length >= 2 &&
            (() => {
              const dup = applications.find(
                (a) =>
                  a.companyName.toLowerCase() === appForm.companyName.trim().toLowerCase()
              );
              if (!dup) return null;
              return (
                <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-400 shrink-0" />
                  <span>
                    You already applied to <strong>{dup.companyName}</strong> on{" "}
                    {new Date(dup.appliedDate).toLocaleDateString()} via {dup.appliedPlatform}.
                  </span>
                </div>
              );
            })()}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Company Name *"
              required
              placeholder="e.g. TCS, Razorpay, TechCorp"
              value={appForm.companyName}
              onChange={(e) => setAppForm((p) => ({ ...p, companyName: e.target.value }))}
            />
            <Input
              label="Role / Job Title"
              placeholder="e.g. Junior MERN Stack Developer"
              value={appForm.roleTitle}
              onChange={(e) => setAppForm((p) => ({ ...p, roleTitle: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Location"
              placeholder="e.g. Pune / Bangalore"
              value={appForm.location}
              onChange={(e) => setAppForm((p) => ({ ...p, location: e.target.value }))}
            />
            <Input
              label="Experience Required"
              placeholder="e.g. 0-1 yr, Fresher, 1-2 yrs"
              value={appForm.experienceRequired}
              onChange={(e) => setAppForm((p) => ({ ...p, experienceRequired: e.target.value }))}
            />
            <Input
              label="Applied Date"
              type="date"
              value={appForm.appliedDate}
              onChange={(e) => setAppForm((p) => ({ ...p, appliedDate: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Job Type (Employment Type)"
              value={appForm.jobType}
              onChange={(e) => setAppForm((p) => ({ ...p, jobType: e.target.value }))}
              options={JOB_TYPE_OPTIONS.map((t) => ({ value: t, label: t }))}
            />
            <Select
              label="Work Mode (WFH / Office / Hybrid)"
              value={appForm.workMode}
              onChange={(e) => setAppForm((p) => ({ ...p, workMode: e.target.value }))}
              options={WORK_MODE_OPTIONS.map((w) => ({ value: w, label: w }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Applied Via (Platform / Way)"
              value={appForm.appliedPlatform}
              onChange={(e) => setAppForm((p) => ({ ...p, appliedPlatform: e.target.value }))}
              options={PLATFORM_OPTIONS.map((p) => ({ value: p, label: p }))}
            />
            <Select
              label="Application Status"
              value={appForm.status}
              onChange={(e) => setAppForm((p) => ({ ...p, status: e.target.value }))}
              options={[
                { value: "applied", label: "Applied" },
                { value: "hr_call", label: "HR Call Received" },
                { value: "assignment", label: "Assignment / Task" },
                { value: "interview", label: "Interview Scheduled" },
                { value: "offer", label: "Offer" },
                { value: "rejected", label: "Rejected" }
              ]}
            />
          </div>

          {appForm.appliedPlatform === "Other" && (
            <Input
              label="Custom Platform / Way"
              placeholder="e.g. Cutshort, Instahyre, WhatsApp HR"
              value={appForm.customPlatform}
              onChange={(e) => setAppForm((p) => ({ ...p, customPlatform: e.target.value }))}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Career Page URL or HR Gmail (Optional)"
              placeholder="e.g. https://company.com/careers/... or hr@company.com"
              value={appForm.applicationLinkOrEmail}
              onChange={(e) => setAppForm((p) => ({ ...p, applicationLinkOrEmail: e.target.value }))}
            />
            <Select
              label="Resume Variant Used"
              value={appForm.resumeId || ""}
              onChange={(e) => {
                const chosen = resumeVariants.find((r) => r._id === e.target.value);
                setAppForm((p) => ({
                  ...p,
                  resumeId: e.target.value,
                  resumeTitle: chosen ? chosen.title : ""
                }));
              }}
              options={[
                { value: "", label: "Not linked / General Resume" },
                ...resumeVariants.map((r) => ({
                  value: r._id,
                  label: r.isMaster ? `${r.title} (Master)` : r.title
                }))
              ]}
            />
          </div>

          <Textarea
            label="Job Description (Paste Full Raw Text Here — 1 Single Box)"
            rows={7}
            placeholder="Paste everything copied from the job posting (Job Brief, Requirements, Responsibilities, Skills — whatever is available)..."
            value={appForm.jobDescriptionRaw}
            onChange={(e) => setAppForm((p) => ({ ...p, jobDescriptionRaw: e.target.value }))}
            className="text-xs leading-relaxed"
          />

          <Input
            label="Personal Notes (Optional)"
            placeholder="e.g. Sent resume via Gmail to Priya HR, expected 4 LPA"
            value={appForm.notes}
            onChange={(e) => setAppForm((p) => ({ ...p, notes: e.target.value }))}
          />

          <div className="pt-2 flex justify-end gap-2 border-t border-white/[0.08]">
            <Button variant="outline" size="sm" onClick={() => setShowAppModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="indigo" size="sm" icon={Save} loading={savingApp}>
              {editingAppId ? "Save Changes" : "Save Application"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* =====================================================================
          VIEW FULL JD & DETAILS MODAL (FOR INSTANT HR CALL REFERENCE)
         ===================================================================== */}
      <Modal
        isOpen={!!viewingApp}
        onClose={() => setViewingApp(null)}
        title={viewingApp ? `${viewingApp.companyName} — ${viewingApp.roleTitle}` : "Job Details"}
        icon={Briefcase}
        maxWidth="max-w-2xl"
        footer={
          viewingApp && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={Edit3}
                  onClick={() => {
                    const target = viewingApp;
                    setViewingApp(null);
                    openEditApplicationModal(target);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="indigo"
                  size="sm"
                  icon={Sparkles}
                  onClick={() => handleUseAppInWriter(viewingApp, "hr_email")}
                >
                  Write Follow-Up / Cover
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={() => setViewingApp(null)}>
                Close
              </Button>
            </div>
          )
        }
      >
        {viewingApp && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded bg-[#08090C] border border-white/[0.08]">
                <span className="text-[10px] font-mono text-zinc-500 block">APPLIED VIA</span>
                <span className="font-semibold text-indigo-300">
                  {viewingApp.appliedPlatform === "Other" && viewingApp.customPlatform
                    ? viewingApp.customPlatform
                    : viewingApp.appliedPlatform}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#08090C] border border-white/[0.08]">
                <span className="text-[10px] font-mono text-zinc-500 block">WORK MODE &amp; TYPE</span>
                <span className="font-semibold text-emerald-300">
                  {viewingApp.workMode || "Onsite"} • {viewingApp.jobType || "Full-Time"}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#08090C] border border-white/[0.08]">
                <span className="text-[10px] font-mono text-zinc-500 block">DATE</span>
                <span className="font-semibold text-zinc-200">
                  {new Date(viewingApp.appliedDate).toLocaleDateString("en-IN")}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#08090C] border border-white/[0.08]">
                <span className="text-[10px] font-mono text-zinc-500 block">LOCATION</span>
                <span className="font-semibold text-zinc-200">{viewingApp.location || "—"}</span>
              </div>
              <div className="p-2.5 rounded bg-[#08090C] border border-white/[0.08] col-span-2 sm:col-span-2">
                <span className="text-[10px] font-mono text-zinc-500 block">EXPERIENCE REQUIRED</span>
                <span className="font-semibold text-zinc-200">{viewingApp.experienceRequired || "—"}</span>
              </div>
            </div>

            {viewingApp.applicationLinkOrEmail && (
              <div className="p-2.5 rounded bg-[#08090C] border border-white/[0.08] flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-400 truncate flex items-center gap-1.5">
                  <Globe size={12} className="shrink-0" />
                  <span className="truncate">{viewingApp.applicationLinkOrEmail}</span>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={copiedKey === "app-link" ? Check : Copy}
                  onClick={() => handleCopy("app-link", viewingApp.applicationLinkOrEmail)}
                >
                  {copiedKey === "app-link" ? "Copied" : "Copy"}
                </Button>
              </div>
            )}

            {viewingApp.detectedSkills?.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase text-zinc-500 mr-1">
                  Auto-Detected Skills:
                </span>
                {viewingApp.detectedSkills.map((sk) => (
                  <Badge key={sk} variant="accent" size="sm">
                    {sk}
                  </Badge>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-zinc-500">
                  Saved Raw Job Description
                </span>
                {viewingApp.jobDescriptionRaw && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={FileText}
                      onClick={() => navigate(`/resume-builder?tailorJobId=${viewingApp._id}`)}
                    >
                      Tailor Resume to JD
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={copiedKey === "full-jd" ? Check : Copy}
                      onClick={() => handleCopy("full-jd", viewingApp.jobDescriptionRaw)}
                    >
                      {copiedKey === "full-jd" ? "Copied JD" : "Copy JD"}
                    </Button>
                  </div>
                )}
              </div>
              <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] text-xs sm:text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                {viewingApp.jobDescriptionRaw || "No job description saved."}
              </div>
            </div>

            {viewingApp.notes && (
              <div className="p-3 rounded-lg bg-amber-500/[0.06] border border-amber-500/20 text-xs text-amber-100">
                <strong className="font-mono text-amber-400 block mb-0.5">NOTES:</strong>
                {viewingApp.notes}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={!!deleteAppTarget}
        onClose={() => setDeleteAppTarget(null)}
        onConfirm={confirmDeleteApplication}
        loading={deletingApp}
        title="Delete Job Application"
        description={
          deleteAppTarget
            ? `Remove ${deleteAppTarget.companyName} (${deleteAppTarget.roleTitle}) from your Job Tracker?`
            : ""
        }
        confirmLabel="Delete Application"
      />
    </div>
  );
};

export default ApplyKitPage;
