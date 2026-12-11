import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FileText,
  Download,
  Copy,
  Upload,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ShieldCheck,
  Wand2,
  Globe,
  Bot
} from "lucide-react";
import {
  getResumes,
  importResumePdf,
  cloneResumeVariant,
  updateResumeDoc,
  tailorResumeToJob,
  deleteResumeVariant,
  auditResumeShortlist,
  rewriteResumeBullet,
  downloadResumeDocx
} from "../services/resumeBuilderService";
import { getJobApplications } from "../services/applyKitService";
import { AtsResumeSheet } from "../components/resume/AtsResumeSheet";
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
  ConfirmModal
} from "../components/ui";
import { useToast } from "../context/ToastContext";

const DEFAULT_SECTION_ORDER = [
  "summary",
  "skills",
  "experience",
  "projects",
  "education",
  "certifications"
];

const SECTION_LABELS = {
  summary: "Professional Summary",
  skills: "Technical Skills",
  experience: "Work Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications & Highlights"
};

const EDITOR_TABS = [
  { id: "basics", label: "Basics" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "education", label: "Education" },
  { id: "tailor", label: "Tailor JD" },
  { id: "audit", label: "ATS Audit" },
  { id: "portal", label: "Portal Sync" }
];

const A4_MAX_PX = 1122; // 297mm at 96dpi

const moveArrayItem = (arr, index, delta) => {
  const next = [...arr];
  const target = index + delta;
  if (target < 0 || target >= next.length) return next;
  const [removed] = next.splice(index, 1);
  next.splice(target, 0, removed);
  return next;
};

const SkillGroupInput = ({ skills = [], onChangeSkills }) => {
  const [text, setText] = useState(() => (skills || []).join(", "));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText((skills || []).join(", "));
    }
  }, [skills, focused]);

  return (
    <input
      type="text"
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        const cleaned = text.split(",").map((s) => s.trim()).filter(Boolean);
        setText(cleaned.join(", "));
        onChangeSkills(cleaned);
      }}
      onChange={(e) => {
        const val = e.target.value;
        setText(val);
        onChangeSkills(val.split(",").map((s) => s.trim()).filter(Boolean));
      }}
      placeholder="Comma-separated skills: React.js, TypeScript, Tailwind CSS"
      className="w-full h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2.5 text-xs text-zinc-200"
    />
  );
};

export const ResumeBuilderPage = () => {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingResume, setDeletingResume] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [showCloneBar, setShowCloneBar] = useState(false);
  const [cloneTitle, setCloneTitle] = useState("");
  const [cloneRole, setCloneRole] = useState("");

  const [activeTab, setActiveTab] = useState("basics");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // JD Tailor state
  const [jdRole, setJdRole] = useState("");
  const [jdText, setJdText] = useState("");
  const [tailoring, setTailoring] = useState(false);
  const [jdAnalysis, setJdAnalysis] = useState(null);
  const [highlightJdKeywords, setHighlightJdKeywords] = useState(true);
  const [tailorJobBanner, setTailorJobBanner] = useState("");

  // Shortlist Audit, ATS Bot View & Portal Sync state
  const [auditReport, setAuditReport] = useState(null);
  const [auditing, setAuditing] = useState(false);
  const [previewMode, setPreviewMode] = useState("visual"); // "visual" | "ats"
  const [exportingDocx, setExportingDocx] = useState(false);
  const [rewritingKey, setRewritingKey] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Live 1-page fit calculation & responsive preview scaling
  const sheetRef = useRef(null);
  const previewContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const [pageFitPercent, setPageFitPercent] = useState(85);
  const [mobilePane, setMobilePane] = useState("editor"); // "editor" | "preview" for <xl screens
  const [previewScale, setPreviewScale] = useState(1);
  const [sheetHeightPx, setSheetHeightPx] = useState(1123);

  useEffect(() => {
    loadAllResumes();
  }, []);

  useEffect(() => {
    const jobId = searchParams.get("tailorJobId");
    const resumeIdParam = searchParams.get("resumeId");
    if (!jobId && !resumeIdParam) return;
    if (loading || resumes.length === 0) return;

    if (resumeIdParam) {
      const target = resumes.find((r) => r._id === resumeIdParam);
      if (target && target._id !== activeId) selectResume(target);
    }

    if (jobId) {
      (async () => {
        try {
          const res = await getJobApplications();
          const job = (res?.applications || []).find((a) => a._id === jobId);
          if (job) {
            setJdRole(job.roleTitle || "");
            setJdText(job.jobDescriptionRaw || "");
            setTailorJobBanner(`${job.companyName} — ${job.roleTitle}`);
            setActiveTab("tailor");
            if (job.resumeId) {
              const linked = resumes.find((r) => r._id === String(job.resumeId));
              if (linked) selectResume(linked);
            }
          }
        } catch {
          // ignore if job fetch fails
        } finally {
          const next = new URLSearchParams(searchParams);
          next.delete("tailorJobId");
          next.delete("resumeId");
          setSearchParams(next, { replace: true });
        }
      })();
    }
  }, [searchParams, loading, resumes.length]);

  useEffect(() => {
    if (!activeId || !draft) return;
    const timer = setTimeout(() => {
      runShortlistAudit(activeId, draft);
    }, 450);
    return () => clearTimeout(timer);
  }, [activeId, draft]);

  useEffect(() => {
    if (!sheetRef.current) return;
    const measure = () => {
      if (!sheetRef.current) return;
      const h = sheetRef.current.scrollHeight;
      setSheetHeightPx(h || 1123);
      setPageFitPercent(Math.round((h / A4_MAX_PX) * 100));
    };
    measure();
    const timer = setTimeout(measure, 120);
    return () => clearTimeout(timer);
  }, [draft, mobilePane]);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const A4_WIDTH_PX = 794; // 210mm at 96dpi
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setPreviewScale(Math.min(1, w / A4_WIDTH_PX));
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    window.addEventListener("resize", updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [draft, mobilePane]);

  const flashStatus = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const selectResume = (doc) => {
    setActiveId(doc._id);
    setDraft(JSON.parse(JSON.stringify(doc)));
    setDirty(false);
    setJdAnalysis(null);
  };

  const loadAllResumes = async () => {
    try {
      setLoading(true);
      const res = await getResumes();
      if (res?.success && Array.isArray(res.resumes) && res.resumes.length > 0) {
        setResumes(res.resumes);
        selectResume(res.resumes[0]);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not load resumes.");
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    if (!draft || !activeId) return;
    try {
      setSaving(true);
      setErrorMsg("");
      const res = await updateResumeDoc(activeId, draft);
      if (res?.success && res.resume) {
        setResumes((prev) => prev.map((r) => (r._id === activeId ? res.resume : r)));
        selectResume(res.resume);
        flashStatus("Resume changes saved!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Failed to save resume.");
    } finally {
      setSaving(false);
    }
  };

  const handleClone = async (e) => {
    e.preventDefault();
    if (!activeId) return;
    try {
      setCloning(true);
      setErrorMsg("");
      if (dirty) await updateResumeDoc(activeId, draft);

      const res = await cloneResumeVariant(activeId, {
        title: cloneTitle.trim() || `${draft?.targetRole || "Role"} Copy`,
        targetRole: cloneRole.trim() || draft?.targetRole
      });
      if (res?.success && res.resume) {
        setResumes((prev) => [res.resume, ...prev]);
        selectResume(res.resume);
        setShowCloneBar(false);
        setCloneTitle("");
        setCloneRole("");
        flashStatus(res.message || "Role version cloned!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Clone failed.");
    } finally {
      setCloning(false);
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImporting(true);
      setErrorMsg("");
      const res = await importResumePdf(file);
      if (res?.success && res.resume) {
        setResumes((prev) => [res.resume, ...prev]);
        selectResume(res.resume);
        flashStatus(res.message || "Imported resume into ATS editor!");
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Could not import resume PDF.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const handleDelete = () => {
    if (!activeId || resumes.length <= 1) return;
    setConfirmDeleteOpen(true);
  };

  const confirmDeleteResume = async () => {
    if (!activeId || resumes.length <= 1) return;
    try {
      setDeletingResume(true);
      const res = await deleteResumeVariant(activeId);
      if (res?.success) {
        const remaining = resumes.filter((r) => r._id !== activeId);
        setResumes(remaining);
        if (remaining[0]) selectResume(remaining[0]);
        flashStatus("Resume deleted.");
        toast.success("Resume variant deleted.");
        setConfirmDeleteOpen(false);
      }
    } catch (err) {
      const msg = err.response?.data?.error || "Delete failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setDeletingResume(false);
    }
  };

  const runShortlistAudit = async (resumeId, snapshot) => {
    try {
      setAuditing(true);
      const res = await auditResumeShortlist(resumeId, snapshot);
      if (res?.success) {
        setAuditReport(res);
      }
    } catch {
      // silent background audit fallback
    } finally {
      setAuditing(false);
    }
  };

  const handleExportDocx = async () => {
    if (!activeId || !draft) return;
    try {
      setExportingDocx(true);
      if (dirty) await handleSave();
      const cleanName = `${draft?.basics?.fullName || "Resume"}_${draft?.targetRole || "ATS"}`
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      await downloadResumeDocx(activeId, `${cleanName || "ATS_Resume"}.docx`);
      toast.success("Clean ATS .docx downloaded!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not export .docx file.");
    } finally {
      setExportingDocx(false);
    }
  };

  const handleRewriteBullet = async (sectionKey, itemIndex, bulletIndex, bulletText, contextTitle) => {
    if (!activeId || !bulletText?.trim()) return;
    const key = `${sectionKey}-${itemIndex}-${bulletIndex}`;
    try {
      setRewritingKey(key);
      const res = await rewriteResumeBullet(activeId, { bulletText, contextTitle });
      if (res?.success && res.strongRewrite) {
        updateDraft((p) => {
          const list = [...(p[sectionKey] || [])];
          const bullets = [...(list[itemIndex]?.bullets || [])];
          bullets[bulletIndex] = { ...bullets[bulletIndex], text: res.strongRewrite };
          list[itemIndex] = { ...list[itemIndex], bullets };
          return { ...p, [sectionKey]: list };
        });
        toast.success("Bullet rewritten! Replace [X%] with your real number if applicable.");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not rewrite bullet.");
    } finally {
      setRewritingKey("");
    }
  };

  const handleCopyText = async (key, text, label = "Copied") => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(`${label} copied!`);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      toast.error("Copy failed.");
    }
  };

  const handleDownloadTxt = () => {
    const txt = auditReport?.plainTextResume || "";
    if (!txt) return;
    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(draft?.basics?.fullName || "Resume").replace(/\s+/g, "_")}_ATS_PlainText.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleInsertSuggestedBullet = (bulletText) => {
    updateDraft((p) => {
      if (Array.isArray(p.experience) && p.experience.length > 0) {
        const list = [...p.experience];
        list[0] = {
          ...list[0],
          bullets: [...(list[0].bullets || []), { text: bulletText, visible: true }]
        };
        return { ...p, experience: list };
      }
      if (Array.isArray(p.projects) && p.projects.length > 0) {
        const list = [...p.projects];
        list[0] = {
          ...list[0],
          bullets: [...(list[0].bullets || []), { text: bulletText, visible: true }]
        };
        return { ...p, projects: list };
      }
      return p;
    });
    toast.success("Inserted bullet into your top Experience/Project!");
  };

  const handleExportPdf = async () => {
    if (dirty && activeId) {
      await handleSave();
    }
    const prevTitle = document.title;
    const cleanName = `${draft?.basics?.fullName || "Resume"}_${draft?.targetRole || "ATS"}`
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    document.title = cleanName || "ATS_Resume";
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  const handleTailorJd = async (e) => {
    e.preventDefault();
    if (!jdText.trim() || !activeId) return;
    try {
      setTailoring(true);
      setErrorMsg("");
      if (dirty) await updateResumeDoc(activeId, draft);
      const res = await tailorResumeToJob(activeId, {
        jobTitle: jdRole.trim() || draft?.targetRole || "Target Role",
        jobDescription: jdText.trim()
      });
      if (res?.success) setJdAnalysis(res.analysis);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "JD analysis failed.");
    } finally {
      setTailoring(false);
    }
  };

  const handleAddMissingSkill = (skill) => {
    updateDraft((prev) => {
      const groups = [...(prev.skillGroups || [])];
      if (groups.length === 0) {
        groups.push({ category: "Skills", skills: [skill], visible: true });
      } else {
        const exists = groups.some((g) =>
          (g.skills || []).some((s) => s.toLowerCase() === skill.toLowerCase())
        );
        if (!exists) {
          groups[0] = { ...groups[0], skills: [...(groups[0].skills || []), skill] };
        }
      }
      return { ...prev, skillGroups: groups };
    });
    flashStatus(`Added "${skill}" to skills!`);
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-53px)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-zinc-400">Loading 1-Page ATS Resume Studio...</p>
        </div>
      </div>
    );
  }

  const isOverflowing = pageFitPercent > 100;

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-4 font-sans">
      <div className="no-print space-y-4">
        <PageHeader
          breadcrumb="STUDYFLOW // 1-PAGE ATS RESUME BUILDER"
          title="ATS Resume Builder & Role Cloner"
          description="Keep one Master Resume, clone it per role, reorder or toggle bullets without breaking formatting, and export a real selectable-text A4 PDF."
          badge={dirty ? "Unsaved Edits" : "1-Page Locked"}
          actions={
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleImportFile}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                icon={Upload}
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
              >
                {importing ? "Importing..." : "Import PDF"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Copy}
                onClick={() => {
                  setCloneRole(draft?.targetRole || "Frontend React Developer");
                  setCloneTitle("");
                  setShowCloneBar(!showCloneBar);
                }}
              >
                Clone Role
              </Button>
              <Button
                variant={dirty ? "indigo" : "outline"}
                size="sm"
                icon={Save}
                disabled={saving}
                onClick={handleSave}
              >
                {saving ? "Saving..." : dirty ? "Save Changes" : "Saved"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                loading={exportingDocx}
                onClick={handleExportDocx}
              >
                Export .docx
              </Button>
              <Button variant="primary" size="sm" icon={Download} onClick={handleExportPdf}>
                Export PDF
              </Button>
            </div>
          }
        />

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg("")} className="ml-4 text-rose-400 hover:text-white">✕</button>
          </div>
        )}

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={14} />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Resume Variants Switcher + Clone Inline Bar */}
        <Card>
          <CardContent className="py-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono uppercase text-zinc-400 mr-1 flex items-center gap-1">
                  <Layers size={13} /> Versions:
                </span>
                {resumes.map((r) => (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => selectResume(r)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                      r._id === activeId
                        ? "bg-indigo-600 border-indigo-500 text-white"
                        : "bg-[#08090C] border-white/[0.1] text-zinc-300 hover:text-white"
                    }`}
                  >
                    {r.title}
                    {r.isMaster && <span className="ml-1.5 text-[10px] opacity-80">(Master)</span>}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {auditReport?.audit && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("audit")}
                    className="cursor-pointer"
                    title="Click to inspect ATS Shortlist Audit"
                  >
                    <Badge
                      variant={
                        auditReport.audit.score >= 82
                          ? "success"
                          : auditReport.audit.score >= 60
                          ? "warning"
                          : "danger"
                      }
                      size="sm"
                      icon={ShieldCheck}
                    >
                      ATS Score: {auditReport.audit.score}/100
                    </Badge>
                  </button>
                )}
                <Badge variant={isOverflowing ? "warning" : "success"} size="sm">
                  {isOverflowing ? <AlertTriangle size={11} className="mr-1 inline" /> : null}
                  Page Fit: {pageFitPercent}% {isOverflowing ? "(Trim or Compact)" : "(1 Page Safe)"}
                </Badge>
                {isOverflowing && draft?.density !== "compact" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => updateDraft((p) => ({ ...p, density: "compact" }))}
                  >
                    Auto-Compact
                  </Button>
                )}
                {resumes.length > 1 && (
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={handleDelete} title="Delete Variant" />
                )}
              </div>
            </div>

            {showCloneBar && (
              <form
                onSubmit={handleClone}
                className="p-3 rounded-lg bg-[#08090C] border border-indigo-500/30 flex flex-wrap items-end gap-2.5"
              >
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                    New Version Label
                  </label>
                  <input
                    type="text"
                    required
                    value={cloneTitle}
                    onChange={(e) => setCloneTitle(e.target.value)}
                    placeholder="e.g. React Frontend Version"
                    className="w-full h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2.5 text-xs text-white"
                  />
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                    Target Role Headline
                  </label>
                  <input
                    type="text"
                    value={cloneRole}
                    onChange={(e) => setCloneRole(e.target.value)}
                    placeholder="e.g. Junior React.js Developer"
                    className="w-full h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2.5 text-xs text-white"
                  />
                </div>
                <Button type="submit" variant="indigo" size="sm" disabled={cloning}>
                  {cloning ? "Cloning..." : "Create Role Copy"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mobile/Tablet View Switcher (<xl) */}
      {draft && (
        <div className="no-print xl:hidden flex items-center gap-2 p-1 rounded-lg bg-[#0E1015] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setMobilePane("editor")}
            className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
              mobilePane === "editor"
                ? "bg-indigo-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Edit Resume
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("preview")}
            className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
              mobilePane === "preview"
                ? "bg-indigo-600 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Live A4 Preview ({pageFitPercent}%)
          </button>
        </div>
      )}

      {/* Main Split Workspace: Editor (Left) + Live A4 Preview (Right / Print Sheet) */}
      {draft && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: Structured Editor */}
          <div className={`no-print xl:col-span-5 space-y-3 min-w-0 ${mobilePane === "preview" ? "hidden xl:block" : "block"}`}>
            <div className="space-y-2 bg-[#0E1015] p-2.5 rounded-lg border border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mr-1">Edit:</span>
                {EDITOR_TABS.slice(0, 5).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === t.id
                        ? "bg-indigo-600 text-white"
                        : "bg-[#08090C] text-zinc-400 hover:text-zinc-200 border border-white/[0.06]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-white/[0.06]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mr-1">Optimize:</span>
                {EDITOR_TABS.slice(5).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === t.id
                        ? "bg-emerald-600 text-white"
                        : "bg-[#08090C] text-zinc-300 hover:text-white border border-white/[0.08]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <Card>
              <CardContent className="pt-5 space-y-4">
                {/* TAB: BASICS */}
                {activeTab === "basics" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Version Title</label>
                        <input
                          type="text"
                          value={draft.title || ""}
                          onChange={(e) => updateDraft((p) => ({ ...p, title: e.target.value }))}
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Full Name</label>
                        <input
                          type="text"
                          value={draft.basics?.fullName || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, fullName: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                          Role Headline (Right below name)
                        </label>
                        <input
                          type="text"
                          value={draft.basics?.headline || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              targetRole: e.target.value,
                              basics: { ...p.basics, headline: e.target.value }
                            }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Email</label>
                        <input
                          type="text"
                          value={draft.basics?.email || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, email: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Phone</label>
                        <input
                          type="text"
                          value={draft.basics?.phone || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, phone: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Location</label>
                        <input
                          type="text"
                          value={draft.basics?.location || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, location: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">LinkedIn URL</label>
                        <input
                          type="text"
                          value={draft.basics?.linkedinUrl || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, linkedinUrl: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">GitHub URL</label>
                        <input
                          type="text"
                          value={draft.basics?.githubUrl || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, githubUrl: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">Portfolio URL</label>
                        <input
                          type="text"
                          value={draft.basics?.portfolioUrl || ""}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, basics: { ...p.basics, portfolioUrl: e.target.value } }))
                          }
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.08] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-mono uppercase text-zinc-400">Professional Summary</label>
                        <button
                          type="button"
                          onClick={() => updateDraft((p) => ({ ...p, showSummary: !(p.showSummary !== false) }))}
                          className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1"
                        >
                          {draft.showSummary !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                          {draft.showSummary !== false ? "Visible" : "Hidden"}
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={draft.summary || ""}
                        onChange={(e) => updateDraft((p) => ({ ...p, summary: e.target.value }))}
                        className="w-full bg-[#08090C] border border-white/[0.1] rounded p-2.5 text-xs text-white leading-relaxed"
                      />
                    </div>

                    {/* Section Reordering Control */}
                    <div className="pt-2 border-t border-white/[0.08] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] font-mono uppercase text-zinc-400">
                          Section Order (Top → Bottom)
                        </label>
                        <span className="text-[10px] font-mono text-zinc-500">
                          Move Projects/Skills higher for fresher roles
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {(Array.isArray(draft.sectionOrder) && draft.sectionOrder.length > 0
                          ? draft.sectionOrder
                          : DEFAULT_SECTION_ORDER
                        ).map((secKey, idx, arr) => (
                          <div
                            key={secKey}
                            className="px-2.5 py-1.5 rounded bg-[#08090C] border border-white/[0.08] flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-medium text-zinc-200 truncate">
                              {idx + 1}. {SECTION_LABELS[secKey] || secKey}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  updateDraft((p) => {
                                    const base =
                                      Array.isArray(p.sectionOrder) && p.sectionOrder.length > 0
                                        ? p.sectionOrder
                                        : DEFAULT_SECTION_ORDER;
                                    return { ...p, sectionOrder: moveArrayItem(base, idx, -1) };
                                  })
                                }
                                className="p-1 text-zinc-400 hover:text-white disabled:opacity-30"
                                title="Move Section Up"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === arr.length - 1}
                                onClick={() =>
                                  updateDraft((p) => {
                                    const base =
                                      Array.isArray(p.sectionOrder) && p.sectionOrder.length > 0
                                        ? p.sectionOrder
                                        : DEFAULT_SECTION_ORDER;
                                    return { ...p, sectionOrder: moveArrayItem(base, idx, 1) };
                                  })
                                }
                                className="p-1 text-zinc-400 hover:text-white disabled:opacity-30"
                                title="Move Section Down"
                              >
                                <ArrowDown size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB: SKILLS */}
                {activeTab === "skills" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-zinc-400">
                        Reorder categories with ↑ / ↓ for the target company (e.g., React first vs Node first).
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            skillGroups: [...(p.skillGroups || []), { category: "New Group", skills: [], visible: true }]
                          }))
                        }
                      >
                        Add Group
                      </Button>
                    </div>

                    {(draft.skillGroups || []).map((group, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <input
                            type="text"
                            value={group.category}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.skillGroups];
                                list[idx] = { ...list[idx], category: e.target.value };
                                return { ...p, skillGroups: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2.5 text-xs font-semibold text-white flex-1 min-w-[140px]"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, skillGroups: moveArrayItem(p.skillGroups, idx, -1) }))
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                              title="Move Up"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, skillGroups: moveArrayItem(p.skillGroups, idx, 1) }))
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                              title="Move Down"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => {
                                  const list = [...p.skillGroups];
                                  list[idx] = { ...list[idx], visible: !(list[idx].visible !== false) };
                                  return { ...p, skillGroups: list };
                                })
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                              title="Toggle Visibility"
                            >
                              {group.visible !== false ? <Eye size={13} /> : <EyeOff size={13} className="text-zinc-600" />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  skillGroups: p.skillGroups.filter((_, i) => i !== idx)
                                }))
                              }
                              className="p-1 text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <SkillGroupInput
                          skills={group.skills || []}
                          onChangeSkills={(nextSkills) =>
                            updateDraft((p) => {
                              const list = [...p.skillGroups];
                              list[idx] = { ...list[idx], skills: nextSkills };
                              return { ...p, skillGroups: list };
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB: EXPERIENCE */}
                {activeTab === "experience" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-zinc-400">Toggle bullets ON/OFF or reorder without touching layout.</p>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            experience: [
                              ...(p.experience || []),
                              {
                                role: "Developer",
                                company: "Company Name",
                                location: "Pune",
                                duration: "2025 - Present",
                                bullets: [{ text: "Built responsive web modules using React and Node.js.", visible: true }],
                                visible: true
                              }
                            ]
                          }))
                        }
                      >
                        Add Experience
                      </Button>
                    </div>

                    {(draft.experience || []).map((exp, eIdx) => (
                      <div key={eIdx} className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-indigo-300">{exp.role || "Role"}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, experience: moveArrayItem(p.experience, eIdx, -1) }))
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, experience: moveArrayItem(p.experience, eIdx, 1) }))
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => {
                                  const list = [...p.experience];
                                  list[eIdx] = { ...list[eIdx], visible: !(list[eIdx].visible !== false) };
                                  return { ...p, experience: list };
                                })
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              {exp.visible !== false ? <Eye size={13} /> : <EyeOff size={13} />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== eIdx) }))
                              }
                              className="p-1 text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={exp.role || ""}
                            placeholder="Job Title"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.experience];
                                list[eIdx] = { ...list[eIdx], role: e.target.value };
                                return { ...p, experience: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={exp.company || ""}
                            placeholder="Company Name"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.experience];
                                list[eIdx] = { ...list[eIdx], company: e.target.value };
                                return { ...p, experience: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={exp.location || ""}
                            placeholder="Location"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.experience];
                                list[eIdx] = { ...list[eIdx], location: e.target.value };
                                return { ...p, experience: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={exp.duration || ""}
                            placeholder="Jan 2025 - Dec 2025"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.experience];
                                list[eIdx] = { ...list[eIdx], duration: e.target.value };
                                return { ...p, experience: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1.5 pt-1">
                          {(exp.bullets || []).map((bl, bIdx) => (
                            <div key={bIdx} className="flex items-start gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const list = [...p.experience];
                                    const bullets = [...(list[eIdx].bullets || [])];
                                    bullets[bIdx] = { ...bullets[bIdx], visible: !(bullets[bIdx].visible !== false) };
                                    list[eIdx] = { ...list[eIdx], bullets };
                                    return { ...p, experience: list };
                                  })
                                }
                                className="p-1.5 text-zinc-400 hover:text-white shrink-0"
                                title="Show/Hide bullet"
                              >
                                {bl.visible !== false ? <Eye size={12} /> : <EyeOff size={12} className="text-zinc-600" />}
                              </button>
                              <textarea
                                rows={2}
                                value={bl.text || ""}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const list = [...p.experience];
                                    const bullets = [...(list[eIdx].bullets || [])];
                                    bullets[bIdx] = { ...bullets[bIdx], text: e.target.value };
                                    list[eIdx] = { ...list[eIdx], bullets };
                                    return { ...p, experience: list };
                                  })
                                }
                                className="flex-1 min-w-0 bg-[#0E1015] border border-white/[0.1] rounded p-1.5 text-xs text-zinc-200"
                              />
                              <button
                                type="button"
                                disabled={rewritingKey === `experience-${eIdx}-${bIdx}`}
                                onClick={() =>
                                  handleRewriteBullet(
                                    "experience",
                                    eIdx,
                                    bIdx,
                                    bl.text,
                                    `${exp.role} @ ${exp.company}`
                                  )
                                }
                                className="p-1.5 text-indigo-400 hover:text-indigo-300 disabled:opacity-40 cursor-pointer"
                                title="Rewrite bullet with strong action verb & impact"
                              >
                                <Wand2 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const list = [...p.experience];
                                    list[eIdx] = {
                                      ...list[eIdx],
                                      bullets: list[eIdx].bullets.filter((_, i) => i !== bIdx)
                                    };
                                    return { ...p, experience: list };
                                  })
                                }
                                className="p-1.5 text-zinc-500 hover:text-rose-400"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Plus}
                            onClick={() =>
                              updateDraft((p) => {
                                const list = [...p.experience];
                                list[eIdx] = {
                                  ...list[eIdx],
                                  bullets: [...(list[eIdx].bullets || []), { text: "New impact achievement bullet.", visible: true }]
                                };
                                return { ...p, experience: list };
                              })
                            }
                          >
                            Add Bullet
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB: PROJECTS */}
                {activeTab === "projects" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-zinc-400">Move matching projects to the top using ↑ / ↓.</p>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            projects: [
                              ...(p.projects || []),
                              {
                                name: "New Project",
                                techStack: "React, Node.js, MongoDB",
                                linkUrl: "",
                                bullets: [{ text: "Built full-stack features with clean UI and REST APIs.", visible: true }],
                                visible: true
                              }
                            ]
                          }))
                        }
                      >
                        Add Project
                      </Button>
                    </div>

                    {(draft.projects || []).map((proj, pIdx) => (
                      <div key={pIdx} className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-emerald-300 truncate">{proj.name || "Project"}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, projects: moveArrayItem(p.projects, pIdx, -1) }))
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, projects: moveArrayItem(p.projects, pIdx, 1) }))
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => {
                                  const list = [...p.projects];
                                  list[pIdx] = { ...list[pIdx], visible: !(list[pIdx].visible !== false) };
                                  return { ...p, projects: list };
                                })
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              {proj.visible !== false ? <Eye size={13} /> : <EyeOff size={13} />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({ ...p, projects: p.projects.filter((_, i) => i !== pIdx) }))
                              }
                              className="p-1 text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={proj.name || ""}
                            placeholder="Project Name"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.projects];
                                list[pIdx] = { ...list[pIdx], name: e.target.value };
                                return { ...p, projects: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={proj.techStack || ""}
                            placeholder="React, Node.js, MongoDB"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.projects];
                                list[pIdx] = { ...list[pIdx], techStack: e.target.value };
                                return { ...p, projects: list };
                              })
                            }
                            className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={proj.linkUrl || ""}
                            placeholder="GitHub or Live URL"
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.projects];
                                list[pIdx] = { ...list[pIdx], linkUrl: e.target.value };
                                return { ...p, projects: list };
                              })
                            }
                            className="sm:col-span-2 h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1.5">
                          {(proj.bullets || []).map((bl, bIdx) => (
                            <div key={bIdx} className="flex items-start gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const list = [...p.projects];
                                    const bullets = [...(list[pIdx].bullets || [])];
                                    bullets[bIdx] = { ...bullets[bIdx], visible: !(bullets[bIdx].visible !== false) };
                                    list[pIdx] = { ...list[pIdx], bullets };
                                    return { ...p, projects: list };
                                  })
                                }
                                className="p-1.5 text-zinc-400 hover:text-white shrink-0"
                              >
                                {bl.visible !== false ? <Eye size={12} /> : <EyeOff size={12} className="text-zinc-600" />}
                              </button>
                              <textarea
                                rows={2}
                                value={bl.text || ""}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const list = [...p.projects];
                                    const bullets = [...(list[pIdx].bullets || [])];
                                    bullets[bIdx] = { ...bullets[bIdx], text: e.target.value };
                                    list[pIdx] = { ...list[pIdx], bullets };
                                    return { ...p, projects: list };
                                  })
                                }
                                className="flex-1 min-w-0 bg-[#0E1015] border border-white/[0.1] rounded p-1.5 text-xs text-zinc-200"
                              />
                              <button
                                type="button"
                                disabled={rewritingKey === `projects-${pIdx}-${bIdx}`}
                                onClick={() =>
                                  handleRewriteBullet(
                                    "projects",
                                    pIdx,
                                    bIdx,
                                    bl.text,
                                    `${proj.name} (${proj.techStack || "MERN"})`
                                  )
                                }
                                className="p-1.5 text-indigo-400 hover:text-indigo-300 disabled:opacity-40 cursor-pointer"
                                title="Rewrite bullet with strong action verb & impact"
                              >
                                <Wand2 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => {
                                    const list = [...p.projects];
                                    list[pIdx] = {
                                      ...list[pIdx],
                                      bullets: list[pIdx].bullets.filter((_, i) => i !== bIdx)
                                    };
                                    return { ...p, projects: list };
                                  })
                                }
                                className="p-1.5 text-zinc-500 hover:text-rose-400"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Plus}
                            onClick={() =>
                              updateDraft((p) => {
                                const list = [...p.projects];
                                list[pIdx] = {
                                  ...list[pIdx],
                                  bullets: [...(list[pIdx].bullets || []), { text: "Key technical highlight or performance result.", visible: true }]
                                };
                                return { ...p, projects: list };
                              })
                            }
                          >
                            Add Bullet
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB: EDUCATION & CERTIFICATIONS */}
                {activeTab === "education" && (
                  <div className="space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">Education</span>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Plus}
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              education: [
                                ...(p.education || []),
                                { degree: "B.Tech / B.E.", institution: "University Name", year: "2024", score: "", visible: true }
                              ]
                            }))
                          }
                        >
                          Add Education
                        </Button>
                      </div>

                      {(draft.education || []).map((ed, idx) => (
                        <div key={idx} className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={ed.degree || ""}
                              placeholder="Degree (e.g. B.Tech CSE)"
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const list = [...p.education];
                                  list[idx] = { ...list[idx], degree: e.target.value };
                                  return { ...p, education: list };
                                })
                              }
                              className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={ed.institution || ""}
                              placeholder="College / University"
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const list = [...p.education];
                                  list[idx] = { ...list[idx], institution: e.target.value };
                                  return { ...p, education: list };
                                })
                              }
                              className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={ed.year || ""}
                              placeholder="Graduation Year"
                              onChange={(e) =>
                                updateDraft((p) => {
                                  const list = [...p.education];
                                  list[idx] = { ...list[idx], year: e.target.value };
                                  return { ...p, education: list };
                                })
                              }
                              className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={ed.score || ""}
                                placeholder="CGPA / % (Optional)"
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const list = [...p.education];
                                    list[idx] = { ...list[idx], score: e.target.value };
                                    return { ...p, education: list };
                                  })
                                }
                                className="h-8 bg-[#0E1015] border border-white/[0.1] rounded px-2 text-xs text-white flex-1"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((p) => ({ ...p, education: p.education.filter((_, i) => i !== idx) }))
                                }
                                className="p-1.5 text-zinc-500 hover:text-rose-400"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">Certifications & Highlights</span>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Plus}
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              certifications: [...(p.certifications || []), { text: "New certification or achievement", visible: true }]
                            }))
                          }
                        >
                          Add Line
                        </Button>
                      </div>

                      {(draft.certifications || []).map((cert, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => {
                                const list = [...p.certifications];
                                list[idx] = { ...list[idx], visible: !(list[idx].visible !== false) };
                                return { ...p, certifications: list };
                              })
                            }
                            className="p-1 text-zinc-400 hover:text-white"
                          >
                            {cert.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                          </button>
                          <input
                            type="text"
                            value={cert.text || ""}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const list = [...p.certifications];
                                list[idx] = { ...list[idx], text: e.target.value };
                                return { ...p, certifications: list };
                              })
                            }
                            className="flex-1 min-w-0 h-8 bg-[#08090C] border border-white/[0.1] rounded px-2.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                certifications: p.certifications.filter((_, i) => i !== idx)
                              }))
                            }
                            className="p-1 text-zinc-500 hover:text-rose-400"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB: TAILOR TO JD */}
                {activeTab === "tailor" && (
                  <div className="space-y-3">
                    {tailorJobBanner && (
                      <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-[11px] text-indigo-200 flex items-center justify-between gap-2">
                        <span>Loaded JD from Job Tracker: <strong>{tailorJobBanner}</strong></span>
                        <button type="button" onClick={() => setTailorJobBanner("")} className="text-indigo-300 hover:text-white">✕</button>
                      </div>
                    )}
                    <form onSubmit={handleTailorJd} className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                          Target Job Role
                        </label>
                        <input
                          type="text"
                          value={jdRole}
                          onChange={(e) => setJdRole(e.target.value)}
                          placeholder="e.g. Junior MERN Stack Developer"
                          className="w-full h-9 bg-[#08090C] border border-white/[0.1] rounded px-3 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                          Paste Company Job Description
                        </label>
                        <textarea
                          rows={5}
                          required
                          value={jdText}
                          onChange={(e) => setJdText(e.target.value)}
                          placeholder="Paste requirements & skills from LinkedIn, Naukri, or Career Page..."
                          className="w-full bg-[#08090C] border border-white/[0.1] rounded p-2.5 text-xs text-white"
                        />
                      </div>
                      <Button type="submit" variant="indigo" size="sm" icon={Sparkles} disabled={tailoring} className="w-full">
                        {tailoring ? "Checking ATS Keywords..." : "Analyze ATS Match & Suggestions"}
                      </Button>
                    </form>

                    {jdAnalysis && (
                      <div className="p-3.5 rounded-lg bg-[#08090C] border border-indigo-500/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">ATS Keyword Match</span>
                          <Badge variant={jdAnalysis.matchScore >= 70 ? "success" : "warning"} size="sm">
                            {jdAnalysis.matchScore}% Match
                          </Badge>
                        </div>

                        {jdAnalysis.missingKeywords?.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-mono uppercase text-amber-400">
                              Missing Keywords (Click to add if you know it):
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {jdAnalysis.missingKeywords.map((kw) => (
                                <button
                                  key={kw}
                                  type="button"
                                  onClick={() => handleAddMissingSkill(kw)}
                                  className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 hover:bg-amber-500/20"
                                >
                                  + {kw}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {jdAnalysis.suggestedSummary && (
                          <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                            <span className="text-[10px] font-mono uppercase text-emerald-400">
                              Suggested Tailored Summary:
                            </span>
                            <p className="text-xs text-zinc-300 leading-relaxed">{jdAnalysis.suggestedSummary}</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                updateDraft((p) => ({
                                  ...p,
                                  summary: jdAnalysis.suggestedSummary,
                                  basics: {
                                    ...p.basics,
                                    headline: jdAnalysis.suggestedHeadline || p.basics?.headline
                                  }
                                }));
                                flashStatus("Applied tailored summary & headline!");
                              }}
                            >
                              Apply Summary & Headline
                            </Button>
                          </div>
                        )}

                        {jdAnalysis.suggestedBullets?.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                            <span className="text-[10px] font-mono uppercase text-indigo-300">
                              Suggested JD-Aligned Bullets (1-Click Insert):
                            </span>
                            <div className="space-y-2">
                              {jdAnalysis.suggestedBullets.map((bul, idx) => (
                                <div key={idx} className="p-2 rounded bg-[#0E1015] border border-white/[0.08] space-y-1.5">
                                  <p className="text-[11px] text-zinc-300 leading-relaxed">{bul}</p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={Plus}
                                    onClick={() => handleInsertSuggestedBullet(bul)}
                                  >
                                    Insert into Top Role/Project
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "audit" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold text-white">All-Platform Shortlist Readiness</h4>
                        <p className="text-[11px] text-zinc-400">
                          Checks quantifiable impact, action verbs, links &amp; ATS hygiene.
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={ShieldCheck}
                        loading={auditing}
                        onClick={() => runShortlistAudit(activeId, draft)}
                      >
                        Re-Audit
                      </Button>
                    </div>

                    {auditReport?.audit ? (
                      <div className="space-y-3">
                        <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-center justify-between">
                          <div>
                            <div className="text-xl font-bold text-white font-mono">
                              {auditReport.audit.score} <span className="text-xs text-zinc-500">/ 100</span>
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {auditReport.audit.stats.metricBullets}/{auditReport.audit.stats.totalBullets} quantified bullets • {auditReport.audit.stats.skillCount} skills
                            </div>
                          </div>
                          <Badge
                            variant={
                              auditReport.audit.score >= 82
                                ? "success"
                                : auditReport.audit.score >= 60
                                ? "warning"
                                : "danger"
                            }
                          >
                            {auditReport.audit.grade}
                          </Badge>
                        </div>

                        <div className="space-y-1.5">
                          {auditReport.audit.checks.map((chk) => (
                            <div
                              key={chk.id}
                              className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                                chk.status === "passed"
                                  ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-200"
                                  : chk.status === "warning"
                                  ? "bg-amber-500/5 border-amber-500/25 text-amber-200"
                                  : "bg-rose-500/10 border-rose-500/30 text-rose-200"
                              }`}
                            >
                              {chk.status === "passed" ? (
                                <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-emerald-400" />
                              ) : (
                                <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-400" />
                              )}
                              <span>{chk.label}</span>
                            </div>
                          ))}
                        </div>

                        {auditReport.audit.weakBullets?.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                            <span className="text-[10px] font-mono uppercase text-amber-400">
                              Bullets Missing Metrics or Strong Action Verbs ({auditReport.audit.weakBullets.length})
                            </span>
                            {auditReport.audit.weakBullets.slice(0, 5).map((wb, idx) => (
                              <div key={idx} className="p-2.5 rounded bg-[#08090C] border border-white/[0.08] space-y-1.5">
                                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-500">
                                  <span>{wb.itemName}</span>
                                  <span>{wb.startsWithWeakVerb ? "Weak opener" : "Add number / metric"}</span>
                                </div>
                                <p className="text-[11px] text-zinc-300">{wb.text}</p>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  icon={Wand2}
                                  loading={rewritingKey === `${wb.section}-${wb.itemIndex}-${wb.bulletIndex}`}
                                  onClick={() =>
                                    handleRewriteBullet(wb.section, wb.itemIndex, wb.bulletIndex, wb.text, wb.itemName)
                                  }
                                >
                                  Rewrite With Impact
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-500 py-6 text-center">Running shortlist audit...</div>
                    )}
                  </div>
                )}

                {activeTab === "portal" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                          <Globe size={13} className="text-sky-400" />
                          <span>Naukri, LinkedIn &amp; Workday Copy Kit</span>
                        </h4>
                        <p className="text-[11px] text-zinc-400">
                          Ready-to-paste snippets generated directly from this Resume variant.
                        </p>
                      </div>
                      <Button variant="outline" size="sm" icon={Download} onClick={handleDownloadTxt}>
                        .TXT
                      </Button>
                    </div>

                    {auditReport?.portalKit ? (
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono uppercase text-emerald-400">
                              Naukri Resume Headline ({auditReport.portalKit.naukriHeadline.length}/250)
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Copy}
                              onClick={() =>
                                handleCopyText("naukriHeadline", auditReport.portalKit.naukriHeadline, "Naukri Headline")
                              }
                            >
                              {copiedKey === "naukriHeadline" ? "Copied" : "Copy"}
                            </Button>
                          </div>
                          <p className="text-xs text-zinc-200 leading-relaxed">
                            {auditReport.portalKit.naukriHeadline}
                          </p>
                        </div>

                        <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono uppercase text-sky-400">
                              Key Skills (Comma-Separated Tags)
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Copy}
                              onClick={() =>
                                handleCopyText("skillsCsv", auditReport.portalKit.keySkillsCsv, "Key Skills")
                              }
                            >
                              {copiedKey === "skillsCsv" ? "Copied" : "Copy"}
                            </Button>
                          </div>
                          <p className="text-xs text-zinc-300 font-mono leading-relaxed">
                            {auditReport.portalKit.keySkillsCsv}
                          </p>
                        </div>

                        <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono uppercase text-indigo-400">
                              LinkedIn About / Career Summary
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Copy}
                              onClick={() =>
                                handleCopyText("liAbout", auditReport.portalKit.linkedinAbout, "LinkedIn About")
                              }
                            >
                              {copiedKey === "liAbout" ? "Copied" : "Copy"}
                            </Button>
                          </div>
                          <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed">
                            {auditReport.portalKit.linkedinAbout}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-500 py-6 text-center">Generating portal snippets...</div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: Live A4 Preview & Print Container */}
          <div className={`xl:col-span-7 space-y-3 ats-print-container min-w-0 ${mobilePane === "editor" ? "hidden xl:block print:block" : "block"}`}>
            <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-[#0E1015] border border-white/[0.08] rounded-lg px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs">
                <FileText size={14} className="text-indigo-400" />
                <span className="font-medium text-white">
                  {previewMode === "ats" ? "ATS Bot Raw Parse View" : "Live 1-Page ATS Preview"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded border border-white/[0.1] bg-[#08090C] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("visual")}
                    className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                      previewMode === "visual" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Visual PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("ats")}
                    className={`px-2.5 py-1 rounded cursor-pointer transition-colors inline-flex items-center gap-1 ${
                      previewMode === "ats" ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Bot size={11} /> ATS Bot View
                  </button>
                </div>

                {jdAnalysis?.matchedKeywords?.length > 0 && previewMode === "visual" && (
                  <button
                    type="button"
                    onClick={() => setHighlightJdKeywords((prev) => !prev)}
                    className={`h-8 px-2.5 rounded border text-[11px] font-mono transition-colors cursor-pointer ${
                      highlightJdKeywords
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-[#08090C] border-white/[0.1] text-zinc-400 hover:text-zinc-200"
                    }`}
                    title="Highlight JD matched keywords on preview (hidden in PDF)"
                  >
                    {highlightJdKeywords ? "JD Highlights: ON" : "JD Highlights: OFF"}
                  </button>
                )}

                <select
                  value={draft.templateStyle || "classic"}
                  onChange={(e) => updateDraft((p) => ({ ...p, templateStyle: e.target.value }))}
                  className="h-8 bg-[#08090C] border border-white/[0.1] rounded px-2 text-xs text-zinc-200"
                >
                  <option value="classic">Template: Classic ATS</option>
                  <option value="modern">Template: Modern Tech</option>
                </select>

                <select
                  value={draft.density || "balanced"}
                  onChange={(e) => updateDraft((p) => ({ ...p, density: e.target.value }))}
                  className="h-8 bg-[#08090C] border border-white/[0.1] rounded px-2 text-xs text-zinc-200"
                >
                  <option value="comfortable">Spacing: Comfortable</option>
                  <option value="balanced">Spacing: Balanced</option>
                  <option value="compact">Spacing: Compact</option>
                </select>
              </div>
            </div>

            {previewMode === "ats" && (
              <div className="no-print p-4 rounded-xl bg-[#0E1015] border border-emerald-500/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                  <div className="text-xs text-emerald-300 font-medium">
                    Exact linear text extracted by Naukri, Workday, Greenhouse &amp; Lever parsers
                  </div>
                  <div className="flex items-center gap-2">
                    {auditReport?.atsParseStats && (
                      <Badge variant="neutral" size="sm">
                        {auditReport.atsParseStats.wordCount} words • {auditReport.atsParseStats.skillsDetected} skills
                      </Badge>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Copy}
                      onClick={() =>
                        handleCopyText("plainAts", auditReport?.plainTextResume || "", "ATS Plain Text")
                      }
                    >
                      {copiedKey === "plainAts" ? "Copied" : "Copy Plain Text"}
                    </Button>
                  </div>
                </div>
                <pre className="text-xs font-mono text-zinc-300 bg-[#08090C] p-4 rounded-lg border border-white/[0.06] whitespace-pre-wrap leading-relaxed max-h-[820px] overflow-y-auto">
                  {auditReport?.plainTextResume || "Loading ATS parse output..."}
                </pre>
              </div>
            )}

            <div
              ref={previewContainerRef}
              className={`w-full overflow-hidden pb-4 ats-print-container ${
                previewMode === "ats" ? "hidden print:block" : ""
              }`}
            >
              <div
                className="ats-scale-outer mx-auto"
                style={{
                  width: `${Math.round(794 * previewScale)}px`,
                  height: `${Math.round(sheetHeightPx * previewScale)}px`
                }}
              >
                <div
                  className="ats-scale-inner origin-top-left"
                  style={{
                    width: "210mm",
                    transform: `scale(${previewScale})`
                  }}
                >
                  <AtsResumeSheet
                    ref={sheetRef}
                    resume={draft}
                    highlightKeywords={highlightJdKeywords ? jdAnalysis?.matchedKeywords || [] : []}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={confirmDeleteResume}
        loading={deletingResume}
        title="Delete Resume Variant"
        description={`Are you sure you want to delete "${draft?.title || "this resume"}"?`}
        confirmLabel="Delete Resume"
      />
    </div>
  );
};

export default ResumeBuilderPage;
