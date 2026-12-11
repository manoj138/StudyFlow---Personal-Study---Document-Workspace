import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Plus,
  Trophy,
  CheckCircle2,
  Clock,
  ArrowRight,
  Trash2,
  Layers,
  Target,
  Flame,
  Copy,
  Archive,
  ArchiveRestore,
  Wand2
} from "lucide-react";
import {
  getChallenges,
  deleteChallenge,
  seedDemoRoadmap,
  cloneChallenge,
  toggleArchiveChallenge
} from "../services/challengeService";
import { CreateChallengeModal } from "../components/challenge/CreateChallengeModal";
import { RoadmapFormatPromptsModal } from "../components/challenge/RoadmapFormatPromptsModal";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import {
  Button,
  Card,
  CardHeader,
  CardContent,
  CardFooter,
  Badge,
  MetricCard,
  PageHeader,
  SearchInput,
  SegmentedTabs,
  ProgressBar,
  EmptyState,
  ConfirmModal
} from "../components/ui";
import { useToast } from "../context/ToastContext";

export const ChallengeHubPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [promptsModalOpen, setPromptsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("active"); // "all" | "active" | "completed" | "archived"
  const [seeding, setSeeding] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadChallenges();
  }, []);

  const loadChallenges = async () => {
    try {
      setLoading(true);
      const data = await getChallenges();
      if (data?.success) {
        setChallenges(data.challenges || []);
      }
    } catch (err) {
      console.error("Failed to load challenges:", err);
      toast.error("Failed to load study roadmaps.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    setDeleteTargetId(id);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      setDeleting(true);
      await deleteChallenge(deleteTargetId);
      setChallenges((prev) => prev.filter((c) => c._id !== deleteTargetId));
      toast.success("Study challenge deleted.");
      setDeleteTargetId(null);
    } catch (err) {
      console.error("Delete challenge error:", err);
      toast.error(err.response?.data?.error || "Could not delete study challenge.");
    } finally {
      setDeleting(false);
    }
  };

  const handleClone = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await cloneChallenge(id);
      if (res?.success && res.roadmap) {
        setChallenges((prev) => [res.roadmap, ...prev]);
        toast.success(res.message || "Cloned roadmap!");
      }
    } catch (err) {
      toast.error("Could not clone roadmap.");
    }
  };

  const handleArchiveToggle = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await toggleArchiveChallenge(id);
      if (res?.success && res.challenge) {
        setChallenges((prev) => prev.map((c) => (c._id === id ? res.challenge : c)));
        toast.success(res.message || "Updated roadmap status.");
      }
    } catch (err) {
      toast.error("Could not update roadmap status.");
    }
  };

  const handleSeedTemplate = async () => {
    try {
      setSeeding(true);
      const res = await seedDemoRoadmap();
      if (res?.success && res.roadmap) {
        toast.success("30-Day Developer Roadmap loaded!");
        navigate(`/challenge/${res.roadmap._id}`);
      }
    } catch (err) {
      console.error("Seed roadmap error:", err);
      toast.error("Could not load 30-Day template.");
    } finally {
      setSeeding(false);
    }
  };

  const nonArchived = challenges.filter((c) => c.status !== "archived");
  const totalChallenges = nonArchived.length;
  const completedTasks = nonArchived.reduce((sum, c) => sum + (c.completedTasks || 0), 0);
  const totalTasks = nonArchived.reduce((sum, c) => sum + (c.totalTasks || 0), 0);
  const overallCompletion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const bestStreak = challenges.reduce((max, c) => Math.max(max, c.currentStreakDays || 0), 0);

  const statusTabs = [
    { id: "active", label: "Active", count: challenges.filter((c) => c.status === "active").length },
    { id: "completed", label: "Completed", count: challenges.filter((c) => c.status === "completed").length },
    { id: "archived", label: "Archived", count: challenges.filter((c) => c.status === "archived").length },
    { id: "all", label: "All", count: challenges.length }
  ];

  const filtered = challenges.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.subtitle?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DocumentScannerLoader message="Loading Study Challenges & Roadmaps..." fullScreen={false} />;
  }

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // STUDY ROADMAPS"
        title="Study Challenge & Roadmap Hub"
        description="Transform any syllabus, prompt, or Library document into an interactive day-by-day roadmap with task carry-forward, streaks, and linked resources."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Wand2}
              onClick={() => setPromptsModalOpen(true)}
            >
              Format Prompts
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Layers}
              loading={seeding}
              onClick={handleSeedTemplate}
            >
              Load 30-Day Template
            </Button>
            <Button
              variant="indigo"
              size="sm"
              icon={Plus}
              onClick={() => setModalOpen(true)}
            >
              New Challenge
            </Button>
          </div>
        }
      />

      {/* Real Workspace Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Active Roadmaps"
          value={totalChallenges}
          subtext="Structured Plans"
          icon={CalendarCheck}
        />
        <MetricCard
          label="Tasks Done"
          value={`${completedTasks}/${totalTasks}`}
          subtext="Checklist Items"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Overall Progress"
          value={`${overallCompletion}%`}
          subtext="Across Active Plans"
          icon={Target}
        />
        <MetricCard
          label="Best Study Streak"
          value={`${bestStreak}d`}
          subtext="Consecutive Days"
          icon={Flame}
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs tabs={statusTabs} activeTab={statusFilter} onChange={setStatusFilter} />
        <div className="w-full lg:w-80">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
            placeholder="Search roadmaps or tech stack..."
          />
        </div>
      </div>

      {/* Roadmaps Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={searchQuery ? "No matching roadmaps" : `No ${statusFilter === "all" ? "" : statusFilter + " "}Roadmaps`}
          description="Create a roadmap from a prompt, syllabus PDF, or Library document, or load the 30-Day Developer template."
          actionLabel="Create New Roadmap"
          actionIcon={Plus}
          actionVariant="indigo"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const pct = item.progressPercent || 0;
            return (
              <Card
                key={item._id}
                interactive
                onClick={() => navigate(`/challenge/${item._id}`)}
                className="flex flex-col justify-between overflow-hidden"
              >
                <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="accent" size="sm">
                      {item.durationDays} Days
                    </Badge>
                    {(item.currentStreakDays || 0) > 0 && (
                      <Badge variant="warning" size="sm" icon={Flame}>
                        {item.currentStreakDays}d
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Copy}
                      onClick={(e) => handleClone(e, item._id)}
                      title="Clone Roadmap"
                      className="text-zinc-500 hover:text-zinc-200 h-7 w-7 p-0"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={item.status === "archived" ? ArchiveRestore : Archive}
                      onClick={(e) => handleArchiveToggle(e, item._id)}
                      title={item.status === "archived" ? "Restore Roadmap" : "Archive Roadmap"}
                      className="text-zinc-500 hover:text-amber-400 h-7 w-7 p-0"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      onClick={(e) => handleDelete(e, item._id)}
                      title="Delete Challenge"
                      className="text-zinc-500 hover:text-rose-400 h-7 w-7 p-0"
                    />
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 py-2">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-100 line-clamp-1">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{item.subtitle}</p>
                    )}
                  </div>

                  {item.tracks && item.tracks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.tracks.slice(0, 3).map((tr, idx) => (
                        <Badge key={idx} variant="neutral" size="sm">
                          {tr.name}
                        </Badge>
                      ))}
                      {item.tracks.length > 3 && (
                        <span className="text-[10px] font-mono text-zinc-500 self-center">
                          +{item.tracks.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-zinc-500">Progress</span>
                      <span className="text-zinc-200 font-semibold">
                        {item.completedTasks || 0}/{item.totalTasks || 0} ({pct}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      size="xs"
                      variant={pct >= 100 ? "success" : "accent"}
                    />
                  </div>
                </CardContent>

                <CardFooter className="pt-2 text-[11px] font-mono text-zinc-400 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Clock size={11} />
                    {item.dailyHours || 4}h / day
                  </span>
                  <span className="flex items-center gap-1 text-indigo-400 font-semibold">
                    Open Roadmap <ArrowRight size={12} />
                  </span>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <CreateChallengeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(newRoadmap) => {
          setChallenges((prev) => [newRoadmap, ...prev]);
          navigate(`/challenge/${newRoadmap._id}`);
        }}
      />

      <RoadmapFormatPromptsModal
        isOpen={promptsModalOpen}
        onClose={() => setPromptsModalOpen(false)}
      />

      <ConfirmModal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Study Challenge"
        description="Are you sure you want to delete this study roadmap? All task progress in it will be lost."
        confirmLabel="Delete Roadmap"
      />
    </div>
  );
};

export default ChallengeHubPage;
