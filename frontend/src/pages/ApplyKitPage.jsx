import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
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
  CheckCircle2
} from "lucide-react";
import {
  getApplyKitData,
  updateApplyVault,
  generateApplyMaterial,
  deleteSavedApplyItem
} from "../services/applyKitService";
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
  SegmentedTabs
} from "../components/ui";

const APPLY_TABS = [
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
  const [activeTab, setActiveTab] = useState("vault");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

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
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);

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

    if (paramTab && ["vault", "writer", "incoming", "outgoing"].includes(paramTab)) {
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
      const res = await getApplyKitData();
      if (res?.success) {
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
    } catch (err) {
      console.error("Failed to load Apply Kit:", err);
      setErrorMsg("Could not load Apply Kit data. Please refresh.");
    } finally {
      setLoading(false);
    }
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
      rate: 0.94,
      onStart: () => setIsSpeakingAudio(true),
      onEnd: () => setIsSpeakingAudio(false),
      onError: () => setIsSpeakingAudio(false)
    });
  };

  const handleToggleCallMic = (cardId) => {
    if (isListening && activePracticeCardId === cardId) {
      stopListening();
      return;
    }
    speechEngine.stop();
    setIsSpeakingAudio(false);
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
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <PageHeader
        breadcrumb="STUDYFLOW // JOB APPLY & HR CALL STUDIO"
        title="Job Apply Kit & HR Call Coach"
        description="Stop opening LinkedIn/GitHub tabs to copy links, get instant resume-based answers for job forms, cover letters & HR emails, and practice real incoming or follow-up HR calls."
        badge={hasResumeProfile ? `Linked: ${resumeTitle}` : "Apply Faster"}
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
          tabs={APPLY_TABS}
          activeTab={activeTab}
          onChange={(nextTab) => {
            speechEngine.stop();
            stopListening();
            setIsSpeakingAudio(false);
            setActiveTab(nextTab);
          }}
        />
      </div>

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
                      icon={Volume2}
                      onClick={() => handlePlayAudio(step.hrAsks)}
                    >
                      Hear HR Ask
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Volume2}
                      onClick={() => handlePlayAudio(step.easyReply)}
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
                      icon={isSpeakingAudio ? VolumeX : Volume2}
                      onClick={() => handlePlayAudio(item.script)}
                    >
                      Listen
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
    </div>
  );
};

export default ApplyKitPage;
