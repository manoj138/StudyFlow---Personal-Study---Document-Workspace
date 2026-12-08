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
  BookOpen
} from "lucide-react";
import {
  getChallenges,
  deleteChallenge,
  seedDemoRoadmap
} from "../services/challengeService";
import { CreateChallengeModal } from "../components/challenge/CreateChallengeModal";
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
  const [searchQuery, setSearchQuery] = useState("");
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

  const totalChallenges = challenges.length;
  const completedTasks = challenges.reduce((sum, c) => sum + (c.completedTasks || 0), 0);
  const totalTasks = challenges.reduce((sum, c) => sum + (c.totalTasks || 0), 0);
  const completedChallenges = challenges.filter((c) => c.status === "completed").length;
  const overallCompletion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const filtered = challenges.filter(
    (c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subtitle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return <DocumentScannerLoader message="Loading Study Challenges & Roadmaps..." fullScreen={false} />;
  }

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // STUDY ROADMAPS"
        title="Study Challenge & Roadmap Hub"
        description="Transform any syllabus, text, or PDF into an interactive day-by-day developer roadmap with checkable tasks and linked study resources."
        actions={
          <div className="flex flex-wrap items-center gap-2">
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
          icon={BookOpen}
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
          subtext="Across All Plans"
          icon={Target}
        />
        <MetricCard
          label="Completed Plans"
          value={completedChallenges}
          subtext="100% Finished"
          icon={Trophy}
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="w-full sm:w-80">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
            placeholder="Search roadmaps or tech stack..."
          />
        </div>
        <span className="text-xs font-mono text-zinc-500 self-end sm:self-auto">
          Showing {filtered.length} of {challenges.length} roadmap{challenges.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Roadmaps Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={searchQuery ? "No matching roadmaps" : "No Study Roadmaps Yet"}
          description="Create a custom roadmap from a prompt or syllabus PDF, or load the 30-Day Full Stack Developer template."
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
                  <Badge variant="accent" size="sm">
                    {item.durationDays} Days
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={(e) => handleDelete(e, item._id)}
                    title="Delete Challenge"
                    className="text-zinc-500 hover:text-rose-400 h-7 w-7 p-0"
                  />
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
