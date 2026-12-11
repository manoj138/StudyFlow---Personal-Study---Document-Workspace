import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Terminal,
  Code2,
  Bug,
  Sparkles,
  Flame,
  Clock,
  CheckCircle2,
  ArrowRight,
  Trash2,
  Zap,
  ShieldAlert,
  RotateCcw,
  Layers,
  FolderPlus,
  Upload,
  Wand2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus
} from "lucide-react";
import {
  getCodingLabOverview,
  createCodingStack,
  deleteCodingStack,
  importCodingLabMarkdown,
  convertVibeCodeToDrill,
  deleteCustomCodingDrill,
  seedStarterCodingPack
} from "../services/codingLabService";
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
  Select,
  Input,
  Textarea,
  SearchInput,
  ProgressBar,
  EmptyState,
  Modal,
  ConfirmModal
} from "../components/ui";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import { useToast } from "../context/ToastContext";

const MODE_META = {
  write_scratch: { label: "Write From Scratch", variant: "accent", icon: Code2 },
  bug_hunt: { label: "Bug Hunt", variant: "danger", icon: Bug },
  fill_logic: { label: "Fill Logic", variant: "warning", icon: Layers }
};

const RUST_META = {
  fresh: { label: "Fresh", variant: "success" },
  warming: { label: "Warming", variant: "warning" },
  rusty: { label: "Rusty", variant: "danger" },
  untouched: { label: "Untouched", variant: "neutral" }
};

export const CodingLabHubPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const initialTab = searchParams.get("tab") || "drills";
  const [activeTab, setActiveTab] = useState(
    ["drills", "due", "vibe"].includes(initialTab) ? initialTab : "drills"
  );
  const [selectedStackId, setSelectedStackId] = useState(searchParams.get("stackId") || "all");
  const [selectedMode, setSelectedMode] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);

  // Create Stack Modal
  const [showStackModal, setShowStackModal] = useState(false);
  const [newStackName, setNewStackName] = useState("");
  const [newStackLang, setNewStackLang] = useState("javascript");
  const [newStackColor, setNewStackColor] = useState("#6366F1");
  const [creatingStack, setCreatingStack] = useState(false);

  // Format Prompt Modal
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Upload .MD Bulk Tasks Modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadStackId, setUploadStackId] = useState("__new__");
  const [newUploadStackName, setNewUploadStackName] = useState("");
  const [newUploadStackLang, setNewUploadStackLang] = useState("javascript");
  const [uploadDefaultMode, setUploadDefaultMode] = useState("write_scratch");
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadMdText, setUploadMdText] = useState("");
  const [importingMd, setImportingMd] = useState(false);
  const [seedingStarter, setSeedingStarter] = useState(false);

  // Vibe-to-Practice converter state
  const [vibeTitle, setVibeTitle] = useState("");
  const [vibeStackId, setVibeStackId] = useState("");
  const [vibeMode, setVibeMode] = useState("fill_logic");
  const [vibeCode, setVibeCode] = useState("");
  const [converting, setConverting] = useState(false);

  // Delete confirmation (either custom drill or custom stack)
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'drill' | 'stack', id, label }
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (urlTab && ["drills", "due", "vibe"].includes(urlTab)) {
      setActiveTab(urlTab);
    }
    const urlStack = searchParams.get("stackId");
    if (urlStack) {
      setSelectedStackId(urlStack);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOverview();
    }, search ? 260 : 0);
    return () => clearTimeout(timer);
  }, [selectedStackId, selectedMode, activeTab, search, page]);

  const loadOverview = async () => {
    try {
      const res = await getCodingLabOverview({
        stackId: selectedStackId,
        mode: selectedMode,
        filter: activeTab === "due" ? "due" : "all",
        search,
        page,
        limit: 24
      });
      if (res?.success) {
        setOverview(res);
        const fetchedStacks = res.radar || [];
        if (fetchedStacks.length > 0) {
          setUploadStackId((prev) =>
            prev && (prev === "__new__" || fetchedStacks.some((s) => s.id === prev))
              ? prev
              : fetchedStacks[0].id
          );
          setVibeStackId((prev) =>
            prev && fetchedStacks.some((s) => s.id === prev) ? prev : fetchedStacks[0].id
          );
        } else {
          setUploadStackId("__new__");
          setVibeStackId("");
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not load Coding Lab.");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    setPage(1);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", nextTab);
    setSearchParams(nextParams, { replace: true });
  };

  const handleCreateStack = async (e) => {
    e.preventDefault();
    if (!newStackName.trim()) return;
    try {
      setCreatingStack(true);
      const res = await createCodingStack({
        name: newStackName.trim(),
        language: newStackLang,
        color: newStackColor
      });
      if (res?.success && res.stack) {
        toast.success(res.message || "Stack created!");
        const createdId = res.stack._id;
        setNewStackName("");
        setShowStackModal(false);
        setUploadStackId(createdId);
        setVibeStackId(createdId);
        setSelectedStackId(createdId);
        setPage(1);
        await loadOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not create stack.");
    } finally {
      setCreatingStack(false);
    }
  };

  const handleCopyPrompt = async () => {
    const promptText = overview?.formatPrompt || "";
    if (!promptText) return;
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      toast.success("Copied Coding Lab .md Format Prompt!");
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      toast.error("Could not copy prompt.");
    }
  };

  const handleSeedStarter = async () => {
    try {
      setSeedingStarter(true);
      const res = await seedStarterCodingPack();
      if (res?.success) {
        toast.success(res.message || "Loaded 15 starter MERN practice tasks!");
        await loadOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not load starter pack.");
    } finally {
      setSeedingStarter(false);
    }
  };

  const handleImportMarkdown = async (e) => {
    e.preventDefault();
    const creatingNew = uploadStackId === "__new__" || !uploadStackId;
    if (creatingNew && !newUploadStackName.trim()) {
      toast.warning("Enter a name for the new Stack.");
      return;
    }
    if (!uploadFile && (!uploadMdText || uploadMdText.trim().length < 20)) {
      toast.warning("Upload a .md file or paste Markdown tasks first.");
      return;
    }

    try {
      setImportingMd(true);
      let payload;
      if (uploadFile) {
        const fd = new FormData();
        fd.append("file", uploadFile);
        if (!creatingNew) {
          fd.append("stackId", uploadStackId);
        } else {
          fd.append("newStackName", newUploadStackName.trim());
          fd.append("newStackLanguage", newUploadStackLang);
        }
        fd.append("defaultMode", uploadDefaultMode);
        payload = fd;
      } else {
        payload = {
          ...(creatingNew
            ? { newStackName: newUploadStackName.trim(), newStackLanguage: newUploadStackLang }
            : { stackId: uploadStackId }),
          mdText: uploadMdText,
          defaultMode: uploadDefaultMode
        };
      }

      const res = await importCodingLabMarkdown(payload);
      if (res?.success) {
        toast.success(res.message || `Imported ${res.importedCount} tasks!`);
        setShowUploadModal(false);
        setUploadFile(null);
        setUploadMdText("");
        setNewUploadStackName("");
        const createdStackId = res.stack?.id || res.stackId;
        const nextStackId = createdStackId || (!creatingNew ? uploadStackId : "all");
        if (createdStackId) {
          setUploadStackId(createdStackId);
          setVibeStackId((prev) => prev || createdStackId);
        }
        setSelectedStackId(nextStackId);
        setPage(1);
        handleTabChange("drills");
        await loadOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not import Markdown tasks.");
    } finally {
      setImportingMd(false);
    }
  };

  const handleVibeConvert = async (e) => {
    e.preventDefault();
    if (!vibeCode || vibeCode.trim().length < 20) {
      toast.warning("Paste at least 20 characters of code to convert.");
      return;
    }

    try {
      setConverting(true);
      const res = await convertVibeCodeToDrill({
        title: vibeTitle.trim(),
        stackId: vibeStackId,
        mode: vibeMode,
        code: vibeCode
      });
      if (res?.success && res.drill) {
        toast.success(res.message || "Practice drill ready!");
        setVibeTitle("");
        setVibeCode("");
        navigate(`/coding-lab/${res.drill.id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not convert snippet.");
    } finally {
      setConverting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      if (deleteTarget.type === "stack") {
        const res = await deleteCodingStack(deleteTarget.id);
        toast.success(res?.message || "Stack deleted.");
        if (selectedStackId === deleteTarget.id) {
          setSelectedStackId("all");
        }
      } else {
        await deleteCustomCodingDrill(deleteTarget.id);
        toast.success("Custom drill deleted.");
      }
      setDeleteTarget(null);
      await loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.error || "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <DocumentScannerLoader message="Loading Coding Lab & Stacks..." fullScreen={false} />;
  }

  const stats = overview?.stats || {};
  const radar = overview?.radar || [];
  const dailySprint = overview?.dailySprint || [];
  const visibleDrills = overview?.drills || [];
  const pagination = overview?.pagination || { page: 1, totalPages: 1, total: visibleDrills.length };
  const parserRules = overview?.parserRules || [];

  const stackOptions = radar.map((s) => ({
    value: s.id,
    label: s.isCustomStack ? `${s.label} (Custom • ${s.totalDrills})` : `${s.label} (${s.totalDrills})`
  }));

  const tabs = [
    { id: "drills", label: "All Drills", count: stats.totalDrills || 0, icon: Terminal },
    { id: "due", label: "Due For Recall", count: stats.dueCount || 0, icon: RotateCcw },
    { id: "vibe", label: "Vibe-to-Practice", icon: Sparkles }
  ];

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // MANUAL CODING GYM"
        title="Coding Lab — No-AI Muscle Memory"
        description="Create custom Stacks, upload 400–500 tasks via .md files, and practice daily 15-minute manual drills with paste disabled."
        badge="Detox Mode"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" icon={Wand2} onClick={() => setShowPromptModal(true)}>
              Format Prompt
            </Button>
            <Button variant="outline" size="sm" icon={FolderPlus} onClick={() => setShowStackModal(true)}>
              New Stack
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Upload}
              onClick={() => {
                if (selectedStackId !== "all") {
                  setUploadStackId(selectedStackId);
                } else if (radar.length === 0) {
                  setUploadStackId("__new__");
                } else if (!uploadStackId) {
                  setUploadStackId(radar[0].id);
                }
                setShowUploadModal(true);
              }}
            >
              Upload .md Tasks
            </Button>
            {dailySprint[0] && (
              <Button
                variant="indigo"
                size="sm"
                icon={Zap}
                onClick={() => navigate(`/coding-lab/${dailySprint[0].id}`)}
              >
                Start 15m Sprint
              </Button>
            )}
          </div>
        }
      />

      {/* Primary Workspace Tabs */}
      <div className="flex items-center justify-between gap-3 bg-[#0E1015] p-2 rounded-lg border border-white/[0.08]">
        <SegmentedTabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
      </div>

      {activeTab !== "vibe" && (
        <>
          {/* Top Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <MetricCard
          label="Manual Code Streak"
          value={`${stats.streakDays || 0}d`}
          subtext="Consecutive days coding by hand"
          icon={Flame}
        />
        <MetricCard
          label="Drills Mastered"
          value={`${stats.totalSolved || 0} / ${stats.totalDrills || 0}`}
          subtext={`${stats.customCount || 0} imported / vibe tasks`}
          icon={CheckCircle2}
        />
        <MetricCard
          label="First-Try Pass Rate"
          value={`${stats.firstTryRate || 0}%`}
          subtext="Passed without hints or reveal"
          icon={Code2}
        />
        <MetricCard
          label="Due For Recall"
          value={`${stats.dueCount || 0}`}
          subtext={
            stats.mostRustyTrack
              ? `Most rusty: ${stats.mostRustyTrack.label}`
              : "All stacks active"
          }
          icon={RotateCcw}
          onClick={() => handleTabChange("due")}
        />
      </div>

      {/* Stack Rustiness Radar or Clean Empty Onboarding */}
      {radar.length === 0 ? (
        <Card className="border-indigo-500/25 bg-[#0E1015]">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">No Stacks or Tasks Yet</CardTitle>
            <CardDescription>
              Static sample tasks are hidden by default. Create your own Stack and upload a .md file (up to 500+ tasks), or optionally load the 15 starter MERN tasks below.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2.5">
            <Button variant="indigo" size="sm" icon={FolderPlus} onClick={() => setShowStackModal(true)}>
              Create Your First Stack
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Upload}
              onClick={() => {
                setUploadStackId("__new__");
                setShowUploadModal(true);
              }}
            >
              Upload .md Tasks
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={Sparkles}
              loading={seedingStarter}
              onClick={handleSeedStarter}
            >
              Load 15 Starter MERN Tasks
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold">Stack Rustiness Radar ({radar.length} Stacks)</CardTitle>
            <CardDescription>
              Click any Stack to filter its tasks or upload a 400–500 task .md file into it
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {selectedStackId !== "all" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedStackId("all");
                  setPage(1);
                }}
              >
                Show All Stacks
              </Button>
            )}
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => setShowStackModal(true)}>
              Add Stack
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {radar.map((item) => {
              const rust = RUST_META[item.rustStatus] || RUST_META.untouched;
              const isSelected = selectedStackId === item.id;
              const pct = item.totalDrills > 0 ? Math.round((item.completedDrills / item.totalDrills) * 100) : 0;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedStackId(isSelected ? "all" : item.id);
                    setPage(1);
                    if (activeTab === "vibe") handleTabChange("drills");
                  }}
                  className={`p-3.5 rounded-lg border transition-colors cursor-pointer space-y-2.5 ${
                    isSelected
                      ? "bg-[#171B26] border-indigo-500/50"
                      : "bg-[#08090C] border-white/[0.08] hover:border-white/[0.16]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color || "#6366F1" }}
                      />
                      <span className="text-xs font-semibold text-zinc-100 truncate">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant={rust.variant} size="sm">
                        {rust.label}
                      </Badge>
                      {item.isCustomStack && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ type: "stack", id: item.id, label: item.label });
                          }}
                          className="text-zinc-500 hover:text-rose-400 p-0.5 rounded cursor-pointer"
                          title="Delete Stack & its tasks"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-zinc-400">
                    {item.daysSinceLastCode === null
                      ? "Not practiced yet"
                      : item.daysSinceLastCode === 0
                      ? "Practiced today"
                      : `Last coded ${item.daysSinceLastCode}d ago`}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                      <span>{item.completedDrills}/{item.totalDrills} solved</span>
                      <span>{item.firstTryRate}% 1st-try</span>
                    </div>
                    <ProgressBar value={pct} size="xs" variant={pct === 100 ? "success" : "accent"} />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
      )}

      {/* Today's 15-Min Sprint */}
      {dailySprint.length > 0 && (
        <Card className="border-indigo-500/25 bg-[#0E1015]">
          <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="accent" size="sm">
                  Today&apos;s 15-Min Sprint
                </Badge>
                <span className="text-xs font-mono text-zinc-400">
                  Auto-rotated from your due &amp; rustiest stacks
                </span>
              </div>
              <CardDescription>
                Complete these manually without AI or copy-paste.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dailySprint.map((drill) => {
                const modeInfo = MODE_META[drill.mode] || MODE_META.write_scratch;
                const ModeIcon = modeInfo.icon;
                return (
                  <div
                    key={drill.id}
                    onClick={() => navigate(`/coding-lab/${drill.id}`)}
                    className="p-4 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-indigo-500/40 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Badge variant={modeInfo.variant} size="sm" icon={ModeIcon}>
                            {modeInfo.label}
                          </Badge>
                          <Badge variant="neutral" size="sm">
                            {drill.stackName || drill.track}
                          </Badge>
                        </div>
                        <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1">
                          <Clock size={12} /> {drill.estimatedMinutes}m
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-100">{drill.title}</h4>
                      <p className="text-xs text-zinc-400 line-clamp-2">{drill.prompt}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                      <span className="font-mono text-[11px] text-zinc-500">
                        {drill.progress?.lastPassed ? "Solved • Due for recall" : "Ready to solve"}
                      </span>
                      <span className="text-indigo-400 font-medium inline-flex items-center gap-1">
                        Open Arena <ArrowRight size={13} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
        </>
      )}

      {/* Search + Filters (Arena tabs with stacks only) */}
      {activeTab !== "vibe" && radar.length > 0 && (
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 bg-[#0E1015] p-2.5 rounded-lg border border-white/[0.08]">
            <div className="w-full sm:w-56">
              <SearchInput
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch("");
                  setPage(1);
                }}
                placeholder="Search 500+ tasks..."
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={selectedStackId}
                onChange={(e) => {
                  setSelectedStackId(e.target.value);
                  setPage(1);
                }}
                options={[{ value: "all", label: "All Stacks" }, ...stackOptions]}
              />
            </div>

            <div className="w-full sm:w-40">
              <Select
                value={selectedMode}
                onChange={(e) => {
                  setSelectedMode(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All Modes" },
                  { value: "write_scratch", label: "Write From Scratch" },
                  { value: "bug_hunt", label: "Bug Hunt" },
                  { value: "fill_logic", label: "Fill Logic" }
                ]}
              />
            </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === "vibe" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Sparkles size={15} className="text-indigo-400" />
                <span>Convert Single AI Snippet into a Manual Drill</span>
              </CardTitle>
              <CardDescription>
                Paste a single function, hook, or Express route you got from AI and save it into any Stack. (For 400–500 tasks at once, use &quot;Upload .md Tasks&quot; above.)
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleVibeConvert} className="space-y-4">
                <Input
                  label="Drill Title (Optional)"
                  placeholder="e.g. JWT Refresh Token Middleware"
                  value={vibeTitle}
                  onChange={(e) => setVibeTitle(e.target.value)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Target Stack"
                    value={vibeStackId}
                    onChange={(e) => setVibeStackId(e.target.value)}
                    options={
                      stackOptions.length > 0
                        ? stackOptions
                        : [{ value: "", label: "Auto-create 'Vibe Practice' Stack" }]
                    }
                  />
                  <Select
                    label="Practice Format"
                    value={vibeMode}
                    onChange={(e) => setVibeMode(e.target.value)}
                    options={[
                      { value: "fill_logic", label: "Fill Missing Core Lines" },
                      { value: "bug_hunt", label: "Bug Hunt (Fix Broken Code)" },
                      { value: "write_scratch", label: "Rewrite From Scratch" }
                    ]}
                  />
                </div>

                <Textarea
                  label="Paste AI-Generated Code Snippet"
                  rows={10}
                  required
                  placeholder={`async function retryFetch(fn, retries = 3) {\n  for (let i = 0; i < retries; i++) {\n    try {\n      return await fn();\n    } catch (err) {\n      if (i === retries - 1) throw err;\n    }\n  }\n}`}
                  value={vibeCode}
                  onChange={(e) => setVibeCode(e.target.value)}
                  className="font-mono text-xs leading-relaxed"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1.5">
                    <ShieldAlert size={13} className="text-amber-400" />
                    Paste is disabled inside the Arena!
                  </span>
                  <Button type="submit" variant="indigo" size="sm" icon={Sparkles} loading={converting}>
                    Create Practice Drill
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Need to Add 400–500 Tasks?</CardTitle>
              <CardDescription>Use StudyFlow&apos;s bulk Markdown importer instead of pasting one-by-one</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-zinc-300 leading-relaxed">
              <p>
                1. Click <strong className="text-white">New Stack</strong> to name your Stack (e.g. <span className="font-mono text-indigo-300">My 500 JS Tasks</span>).
              </p>
              <p>
                2. Click <strong className="text-white">Format Prompt</strong> to copy the exact Markdown format prompt.
              </p>
              <p>
                3. Click <strong className="text-white">Upload .md Tasks</strong> to import all tasks in under 1 second without AI timeouts.
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" icon={Wand2} onClick={() => setShowPromptModal(true)}>
                  View Format Prompt
                </Button>
                <Button variant="indigo" size="sm" icon={Upload} onClick={() => setShowUploadModal(true)}>
                  Upload .md Tasks
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : radar.length === 0 ? null : visibleDrills.length === 0 ? (
        <EmptyState
          icon={Terminal}
          title={activeTab === "due" ? "No coding drills due right now" : "No tasks match these filters"}
          description={
            activeTab === "due"
              ? "All practiced tasks are currently fresh. Pick any task from All Drills or upload a .md task file."
              : "Reset filters or upload a .md file of tasks into your selected Stack."
          }
          actionLabel={activeTab === "due" ? "Browse All Drills" : "Upload .md Tasks"}
          onAction={() => {
            if (activeTab === "due") {
              handleTabChange("drills");
            } else {
              setShowUploadModal(true);
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleDrills.map((drill) => {
              const modeInfo = MODE_META[drill.mode] || MODE_META.write_scratch;
              const ModeIcon = modeInfo.icon;
              const passed = Boolean(drill.progress?.lastPassed);

              return (
                <Card
                  key={drill.id}
                  interactive
                  onClick={() => navigate(`/coding-lab/${drill.id}`)}
                  className="p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={modeInfo.variant} size="sm" icon={ModeIcon}>
                          {modeInfo.label}
                        </Badge>
                        <Badge variant="neutral" size="sm">
                          {drill.stackName || drill.track}
                        </Badge>
                      </div>
                      {drill.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ type: "drill", id: drill.id, label: drill.title });
                          }}
                          className="text-zinc-500 hover:text-rose-400 p-1 rounded cursor-pointer"
                          title="Delete custom task"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold text-zinc-100 leading-snug">{drill.title}</h4>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{drill.prompt}</p>
                  </div>

                  <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono">
                    <span className={passed ? "text-emerald-400 flex items-center gap-1" : "text-zinc-500"}>
                      {passed ? (
                        <>
                          <CheckCircle2 size={12} /> Solved ({drill.progress.attempts} tries)
                        </>
                      ) : (
                        `${drill.difficulty} • ${drill.estimatedMinutes}m`
                      )}
                    </span>
                    <span className="text-indigo-400 flex items-center gap-1 font-sans font-medium">
                      Solve <ArrowRight size={12} />
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Pagination Bar for 400-500+ Tasks */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-[#0E1015] border border-white/[0.08] text-xs font-mono text-zinc-400">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={ChevronLeft}
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={ChevronRight}
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Custom Stack Modal */}
      <Modal
        isOpen={showStackModal}
        onClose={() => setShowStackModal(false)}
        title="Create Custom Coding Stack"
        icon={FolderPlus}
        description="Name a Stack (e.g. React Hooks, Express APIs, 500 JS Tasks) to organize your .md task files."
      >
        <form onSubmit={handleCreateStack} className="space-y-4">
          <Input
            label="Stack Name"
            required
            placeholder="e.g. My MERN 500 Tasks, JavaScript Core"
            value={newStackName}
            onChange={(e) => setNewStackName(e.target.value)}
          />

          <Select
            label="Primary Language"
            value={newStackLang}
            onChange={(e) => setNewStackLang(e.target.value)}
            options={[
              { value: "javascript", label: "JavaScript / JSX / Node / MongoDB" },
              { value: "typescript", label: "TypeScript (Auto-transpiled in Arena)" }
            ]}
          />

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Accent Color
            </label>
            <input
              type="color"
              value={newStackColor}
              onChange={(e) => setNewStackColor(e.target.value)}
              className="h-9 w-12 rounded bg-[#08090C] border border-white/[0.1] p-1 cursor-pointer"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-white/[0.08]">
            <Button variant="outline" size="sm" onClick={() => setShowStackModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="indigo" size="sm" loading={creatingStack}>
              Create Stack
            </Button>
          </div>
        </form>
      </Modal>

      {/* Format Prompt Modal */}
      <Modal
        isOpen={showPromptModal}
        onClose={() => setShowPromptModal(false)}
        title="Coding Lab .md Format Prompt"
        icon={Wand2}
        description="Copy this prompt to generate 50–500 tasks in a .md file matching StudyFlow's exact fast parser."
        maxWidth="max-w-2xl"
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowPromptModal(false)}>
              Close
            </Button>
            <Button
              variant="indigo"
              size="sm"
              icon={copiedPrompt ? Check : Copy}
              onClick={handleCopyPrompt}
            >
              {copiedPrompt ? "Copied Prompt!" : "Copy Format Prompt"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {parserRules.length > 0 && (
            <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                How StudyFlow Parses Bulk .md Task Files
              </div>
              <ul className="space-y-1 text-[11px] text-zinc-300 list-disc list-inside">
                {parserRules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          )}

          <Textarea
            label="Copyable Markdown Authoring Prompt"
            rows={14}
            readOnly
            value={overview?.formatPrompt || ""}
            className="font-mono text-xs leading-relaxed"
          />
        </div>
      </Modal>

      {/* Bulk Upload .md Tasks Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => {
          setShowUploadModal(false);
          setUploadFile(null);
        }}
        title="Upload .md Tasks Into Stack"
        icon={Upload}
        description="Import 1 to 500+ tasks from a Markdown (.md) file in under 1 second."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleImportMarkdown} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Target Stack"
              value={uploadStackId}
              onChange={(e) => setUploadStackId(e.target.value)}
              options={[
                ...stackOptions,
                { value: "__new__", label: "+ Create New Stack Inline" }
              ]}
            />
            <Select
              label="Default Task Mode"
              value={uploadDefaultMode}
              onChange={(e) => setUploadDefaultMode(e.target.value)}
              options={[
                { value: "write_scratch", label: "Write From Scratch" },
                { value: "bug_hunt", label: "Bug Hunt" },
                { value: "fill_logic", label: "Fill Missing Logic" }
              ]}
            />
          </div>

          {uploadStackId === "__new__" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-[#08090C] border border-white/[0.08]">
              <Input
                label="New Stack Name"
                required
                placeholder="e.g. DSA 500, Next.js Hooks, React"
                value={newUploadStackName}
                onChange={(e) => setNewUploadStackName(e.target.value)}
              />
              <Select
                label="Stack Language"
                value={newUploadStackLang}
                onChange={(e) => setNewUploadStackLang(e.target.value)}
                options={[
                  { value: "javascript", label: "JavaScript / JSX / Node / MongoDB" },
                  { value: "typescript", label: "TypeScript (Auto-transpiled in Arena)" }
                ]}
              />
            </div>
          )}

          <div className="border border-dashed border-zinc-800 rounded-lg p-5 text-center bg-[#08090C] relative hover:border-indigo-500/40 transition-colors">
            <input
              type="file"
              accept=".md,.markdown,.txt"
              onChange={(e) => {
                if (e.target.files?.[0]) setUploadFile(e.target.files[0]);
                e.target.value = "";
              }}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            {uploadFile ? (
              <div className="space-y-1.5 relative z-10">
                <CheckCircle2 size={22} className="text-emerald-400 mx-auto" />
                <div className="text-xs font-semibold text-zinc-100">{uploadFile.name}</div>
                <div className="text-[10px] font-mono text-zinc-500">
                  {(uploadFile.size / 1024).toFixed(1)} KB ready to import
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setUploadFile(null);
                  }}
                  className="text-[11px] font-mono text-rose-400 hover:text-rose-300 underline cursor-pointer"
                >
                  Clear file &amp; paste Markdown instead
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Upload size={22} className="text-zinc-500 mx-auto" />
                <p className="text-xs text-zinc-300">
                  Click or drop your <span className="font-mono text-indigo-300">.md</span> task file here
                </p>
                <p className="text-[10px] font-mono text-zinc-500">
                  Or paste Markdown tasks directly below
                </p>
              </div>
            )}
          </div>

          {!uploadFile && (
            <Textarea
              label="Or Paste Markdown Tasks Directly"
              rows={7}
              placeholder={`## 1. Reverse Array Without .reverse()\nMode: write_scratch\nEnglish: Write reverseArray(arr) manually.\nMarathi: .reverse() न वापरता array उलटा करा.\n\n### Starter\n\`\`\`javascript\nfunction reverseArray(arr) {\n\n}\n\`\`\`\n\n### Solution\n\`\`\`javascript\nfunction reverseArray(arr) {\n  const out = [];\n  for (let i = arr.length - 1; i >= 0; i--) out.push(arr[i]);\n  return out;\n}\n\`\`\``}
              value={uploadMdText}
              onChange={(e) => setUploadMdText(e.target.value)}
              className="font-mono text-xs"
            />
          )}

          <div className="pt-2 flex items-center justify-between gap-2 border-t border-white/[0.08]">
            <Button
              variant="ghost"
              size="sm"
              icon={Wand2}
              onClick={() => {
                setShowUploadModal(false);
                setShowPromptModal(true);
              }}
            >
              Need .md Format?
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowUploadModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="indigo" size="sm" loading={importingMd}>
                Import Tasks
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={deleteTarget?.type === "stack" ? "Delete Stack & All Tasks" : "Delete Custom Task"}
        description={
          deleteTarget?.type === "stack"
            ? `Are you sure you want to delete "${deleteTarget.label}" and all tasks imported inside it?`
            : `Delete "${deleteTarget?.label}" and its progress history?`
        }
        confirmLabel={deleteTarget?.type === "stack" ? "Delete Stack" : "Delete Task"}
      />
    </div>
  );
};

export default CodingLabHubPage;
