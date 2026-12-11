import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Lightbulb,
  Printer,
  Search,
  Target,
  Wrench,
  Trophy,
  Check,
  Share2,
  Plus,
  Trash2,
  Link2,
  BookOpen,
  Mic,
  Compass,
  Edit3,
  Download,
  FastForward,
  Focus,
  Flame,
  MessageSquare,
  Save
} from "lucide-react";
import {
  getChallengeById,
  toggleSubTask,
  addDaySubTask,
  deleteDaySubTask,
  updateDayDetails,
  addRoadmapDay,
  carryForwardDayTasks,
  linkDayResource
} from "../services/challengeService";
import { getDocuments } from "../services/documentService";
import { getInterviewSets } from "../services/interviewService";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import { Button, Modal, Select, Badge, Input } from "../components/ui";
import { useToast } from "../context/ToastContext";

export const ChallengeViewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // "all" | "pending" | "completed"
  const [selectedPhase, setSelectedPhase] = useState("all");
  const [focusDayMode, setFocusDayMode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Add / Edit Task & Day State
  const [addingDay, setAddingDay] = useState(null);
  const [newTaskText, setNewTaskText] = useState("");
  const [editingTask, setEditingTask] = useState(null); // { dayNumber, taskId, text }
  const [editingDayTitle, setEditingDayTitle] = useState(null); // { dayNumber, title }
  const savingInlineRef = useRef(false);
  const [noteModalDay, setNoteModalDay] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Add New Day Modal
  const [addDayModalOpen, setAddDayModalOpen] = useState(false);
  const [newDayTitle, setNewDayTitle] = useState("");
  const [newDayPhase, setNewDayPhase] = useState("");
  const [newDayTask, setNewDayTask] = useState("");

  // Resource Link Modal State
  const [linkingDay, setLinkingDay] = useState(null);
  const [libDocs, setLibDocs] = useState([]);
  const [intSets, setIntSets] = useState([]);
  const [linkDocId, setLinkDocId] = useState("");
  const [linkSetId, setLinkSetId] = useState("");
  const [savingLink, setSavingLink] = useState(false);

  useEffect(() => {
    loadChallenge();
    Promise.allSettled([getDocuments(), getInterviewSets()]).then(([dRes, iRes]) => {
      if (dRes.status === "fulfilled" && dRes.value?.success) {
        setLibDocs(dRes.value.data || []);
      }
      if (iRes.status === "fulfilled" && iRes.value?.success) {
        setIntSets(iRes.value.interviewSets || []);
      }
    });
  }, [id]);

  const loadChallenge = async () => {
    try {
      setLoading(true);
      const data = await getChallengeById(id);
      if (data?.success && data.challenge) {
        setChallenge(data.challenge);
      } else {
        setError("Could not find this study challenge.");
      }
    } catch (err) {
      console.error("Load challenge error:", err);
      setError("Failed to load study challenge details.");
    } finally {
      setLoading(false);
    }
  };

  // Optimistic Toggle Subtask
  const handleToggleTask = async (dayNumber, taskId, currentCompleted) => {
    if (!challenge) return;
    const nextCompleted = !currentCompleted;

    setChallenge((prev) => {
      if (!prev) return prev;
      let total = 0;
      let done = 0;

      const nextDays = prev.days.map((d) => {
        if (d.dayNumber !== dayNumber) {
          d.subTasks.forEach((t) => {
            total++;
            if (t.completed) done++;
          });
          return d;
        }

        const nextSubTasks = d.subTasks.map((t) => {
          total++;
          if (t.id === taskId || t._id === taskId) {
            if (nextCompleted) done++;
            return { ...t, completed: nextCompleted, completedAt: nextCompleted ? new Date() : null };
          }
          if (t.completed) done++;
          return t;
        });

        const allCompletedInThisDay = nextSubTasks.length > 0 && nextSubTasks.every((t) => t.completed);
        return { ...d, subTasks: nextSubTasks, isDayCompleted: allCompletedInThisDay };
      });

      const nextPct = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        ...prev,
        days: nextDays,
        totalTasks: total,
        completedTasks: done,
        progressPercent: nextPct
      };
    });

    try {
      const res = await toggleSubTask({
        challengeId: challenge._id,
        dayNumber,
        taskId,
        completed: nextCompleted
      });
      if (res?.success && typeof res.currentStreakDays === "number") {
        setChallenge((prev) => (prev ? { ...prev, currentStreakDays: res.currentStreakDays } : prev));
      }
    } catch (err) {
      console.error("Failed to sync task toggle:", err);
      loadChallenge();
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    toast.success("Roadmap link copied!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportMarkdown = () => {
    if (!challenge) return;
    const lines = [
      `# ${challenge.title}`,
      challenge.subtitle ? `> ${challenge.subtitle}` : "",
      `Progress: ${challenge.completedTasks}/${challenge.totalTasks} tasks (${challenge.progressPercent || 0}%)`,
      ""
    ];
    for (const d of challenge.days || []) {
      lines.push(`## Day ${d.dayNumber}: ${d.title.replace(/^Day\s*\d+\s*[–-]\s*/i, "")} (${d.phase || "General"})`);
      for (const t of d.subTasks || []) {
        lines.push(`- [${t.completed ? "x" : " "}] ${t.text}`);
      }
      if (d.dayNote) lines.push(`> Note: ${d.dayNote}`);
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${challenge.title.replace(/[^a-zA-Z0-9]+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Roadmap Markdown checklist!");
  };

  const handleJumpToPendingDay = () => {
    const firstPending = (challenge?.days || []).find((d) => !d.isDayCompleted);
    if (!firstPending) {
      toast.success("All days in this roadmap are completed!");
      return;
    }
    setSelectedPhase("all");
    setActiveFilter("all");
    setSearchQuery("");
    setTimeout(() => {
      const el = document.getElementById(`roadmap-day-${firstPending.dayNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-indigo-400");
        setTimeout(() => el.classList.remove("ring-2", "ring-indigo-400"), 1800);
      }
    }, 50);
  };

  const handleAddSubTask = async (dayNumber) => {
    if (!newTaskText.trim() || !challenge?._id) return;
    try {
      const res = await addDaySubTask(challenge._id, dayNumber, newTaskText.trim());
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        setNewTaskText("");
        setAddingDay(null);
        toast.success(`Added task to Day ${dayNumber}.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not add task.");
    }
  };

  const handleDeleteSubTask = async (e, dayNumber, taskId) => {
    e.stopPropagation();
    if (!challenge?._id) return;
    try {
      const res = await deleteDaySubTask(challenge._id, dayNumber, taskId);
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        toast.success("Task removed.");
      }
    } catch {
      toast.error("Could not delete task.");
    }
  };

  const handleSaveTaskEdit = async () => {
    if (savingInlineRef.current) return;
    if (!editingTask?.text?.trim() || !challenge?._id) {
      setEditingTask(null);
      return;
    }
    savingInlineRef.current = true;
    try {
      const res = await updateDayDetails(challenge._id, editingTask.dayNumber, {
        taskId: editingTask.taskId,
        taskText: editingTask.text.trim()
      });
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        toast.success("Task updated.");
      }
    } catch {
      toast.error("Could not update task.");
    } finally {
      savingInlineRef.current = false;
      setEditingTask(null);
    }
  };

  const handleSaveDayTitle = async () => {
    if (savingInlineRef.current) return;
    if (!editingDayTitle?.title?.trim() || !challenge?._id) {
      setEditingDayTitle(null);
      return;
    }
    savingInlineRef.current = true;
    try {
      const res = await updateDayDetails(challenge._id, editingDayTitle.dayNumber, {
        title: editingDayTitle.title.trim()
      });
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        toast.success(`Updated Day ${editingDayTitle.dayNumber} title.`);
      }
    } catch {
      toast.error("Could not update day title.");
    } finally {
      savingInlineRef.current = false;
      setEditingDayTitle(null);
    }
  };

  const handleSaveDayNote = async () => {
    if (!noteModalDay || !challenge?._id) return;
    try {
      const res = await updateDayDetails(challenge._id, noteModalDay.dayNumber, {
        dayNote: noteDraft
      });
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        setNoteModalDay(null);
        toast.success(`Saved note for Day ${noteModalDay.dayNumber}.`);
      }
    } catch {
      toast.error("Could not save day note.");
    }
  };

  const handleCarryForward = async (e, dayNumber) => {
    e.stopPropagation();
    if (!challenge?._id) return;
    try {
      const res = await carryForwardDayTasks(challenge._id, dayNumber);
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        toast.success(res.message || `Moved pending tasks from Day ${dayNumber} forward.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not carry forward pending tasks.");
    }
  };

  const handleAddNewDay = async (e) => {
    e.preventDefault();
    if (!challenge?._id) return;
    try {
      const res = await addRoadmapDay(challenge._id, {
        title: newDayTitle,
        phase: newDayPhase || challenge.tracks?.[0]?.name || "General",
        firstTask: newDayTask
      });
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        setAddDayModalOpen(false);
        setNewDayTitle("");
        setNewDayPhase("");
        setNewDayTask("");
        toast.success("Added new day to roadmap!");
      }
    } catch {
      toast.error("Could not add new day.");
    }
  };

  const openLinkModal = (day) => {
    setLinkingDay(day);
    setLinkDocId(day.linkedDocId || "");
    setLinkSetId(day.linkedInterviewSetId || "");
  };

  const handleSaveDayLinks = async () => {
    if (!linkingDay || !challenge?._id) return;
    try {
      setSavingLink(true);
      const res = await linkDayResource(challenge._id, linkingDay.dayNumber, {
        linkedDocId: linkDocId || null,
        linkedInterviewSetId: linkSetId || null
      });
      if (res?.success && res.challenge) {
        setChallenge(res.challenge);
        setLinkingDay(null);
        toast.success(`Linked resources saved for Day ${linkingDay.dayNumber}.`);
      }
    } catch {
      toast.error("Could not save resource links.");
    } finally {
      setSavingLink(false);
    }
  };

  // Phase-wise completion % map
  const phaseProgressMap = useMemo(() => {
    const map = {};
    for (const d of challenge?.days || []) {
      const p = d.phase || "General";
      if (!map[p]) map[p] = { done: 0, total: 0 };
      for (const t of d.subTasks || []) {
        map[p].total += 1;
        if (t.completed) map[p].done += 1;
      }
    }
    return map;
  }, [challenge]);

  const currentPendingDay = useMemo(() => {
    if (!challenge?.days?.length) return null;
    return challenge.days.find((d) => !d.isDayCompleted) || challenge.days[challenge.days.length - 1];
  }, [challenge]);

  const filteredDays = useMemo(() => {
    if (!challenge?.days) return [];
    if (focusDayMode && currentPendingDay) {
      return [currentPendingDay];
    }

    return challenge.days.filter((day) => {
      if (selectedPhase !== "all" && day.phase !== selectedPhase) return false;
      if (activeFilter === "completed" && !day.isDayCompleted) return false;
      if (activeFilter === "pending" && day.isDayCompleted) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesDayTitle = day.title.toLowerCase().includes(q);
        const matchesTasks = day.subTasks.some((t) => t.text.toLowerCase().includes(q));
        if (!matchesDayTitle && !matchesTasks) return false;
      }
      return true;
    });
  }, [challenge, focusDayMode, currentPendingDay, selectedPhase, activeFilter, searchQuery]);

  if (loading) {
    return <DocumentScannerLoader message="Loading Roadmap Poster..." fullScreen={false} />;
  }

  if (error || !challenge) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold text-rose-400 mb-2">Roadmap Not Found</h2>
        <p className="text-xs text-zinc-400 mb-4">{error || "Could not retrieve roadmap details."}</p>
        <Link to="/challenge" className="px-4 py-2 rounded-md bg-indigo-600 text-white text-xs font-semibold">
          Return to Challenge Hub
        </Link>
      </div>
    );
  }

  const pct = challenge.progressPercent || 0;

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-3 sm:p-5 lg:p-7 selection:bg-indigo-500/30 print:p-0 print:bg-white print:text-black">
      {/* Top Navigation & Action Controls (Hidden on Print) */}
      <div className="max-w-[1440px] mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={ArrowLeft} onClick={() => navigate("/challenge")}>
            <span className="hidden sm:inline">All Roadmaps</span>
          </Button>

          <Badge variant="accent" size="sm">
            {challenge.completedTasks} / {challenge.totalTasks} Tasks ({pct}%)
          </Badge>

          {(challenge.currentStreakDays || 0) > 0 && (
            <Badge variant="warning" size="sm" icon={Flame}>
              {challenge.currentStreakDays}d Streak
            </Badge>
          )}

          {/* Status Filter Pills (All / Pending / Completed) */}
          <div className="flex items-center bg-[#0E1015] border border-white/[0.08] rounded-md p-0.5 gap-0.5 text-[11px] font-mono">
            {[
              { id: "all", label: "All" },
              { id: "pending", label: "Pending" },
              { id: "completed", label: "Completed" }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setFocusDayMode(false);
                  setActiveFilter(st.id);
                }}
                className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                  !focusDayMode && activeFilter === st.id
                    ? "bg-[#1C202C] text-white font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            variant={focusDayMode ? "indigo" : "outline"}
            size="sm"
            icon={Focus}
            onClick={() => setFocusDayMode((prev) => !prev)}
            title="Show only today's current pending day"
          >
            {focusDayMode ? "Show All Days" : "Focus: Current Day"}
          </Button>

          {!focusDayMode && (
            <Button
              variant="outline"
              size="sm"
              icon={Compass}
              onClick={handleJumpToPendingDay}
              title="Scroll to first pending day"
            >
              <span className="hidden md:inline">Current Day</span>
            </Button>
          )}

          <div className="relative flex-1 sm:flex-initial">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="bg-[#0E1015] border border-white/[0.08] rounded-md pl-8 pr-3 py-1.5 text-base sm:text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 w-full sm:w-40"
            />
          </div>

          <Button variant="outline" size="sm" icon={Plus} onClick={() => setAddDayModalOpen(true)} title="Add Custom Day">
            <span className="hidden lg:inline">Add Day</span>
          </Button>

          <Button variant="outline" size="sm" icon={Download} onClick={handleExportMarkdown} title="Export Markdown Checklist">
            <span className="hidden xl:inline">.MD</span>
          </Button>

          <Button variant="outline" size="sm" icon={Share2} onClick={handleShare} title="Copy Link">
            <span className="hidden xl:inline">{copiedLink ? "Copied!" : "Share"}</span>
          </Button>

          <Button variant="indigo" size="sm" icon={Printer} onClick={handlePrint} title="Print or Save as PDF Poster">
            <span className="hidden xs:inline">Print</span>
          </Button>
        </div>
      </div>

      {/* POSTER CONTAINER */}
      <div className="max-w-[1440px] mx-auto rounded-2xl bg-[#0B0D13] border border-white/[0.1] shadow-2xl p-4 sm:p-6 lg:p-8 space-y-6 relative overflow-hidden print:border-none print:shadow-none print:bg-white print:text-black print:p-2">
        {/* Header Banner */}
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 border-b border-white/[0.08] pb-5 print:border-zinc-300">
          <div className="text-center md:text-left">
            <span className="font-serif italic text-sm font-semibold tracking-wide text-amber-300 print:text-black">
              {challenge.tagline || "Learn • Build • Deploy"}
            </span>
            <div className="text-xs font-bold text-zinc-300 tracking-wider uppercase mt-0.5 print:text-zinc-600">
              Your Dream Career
            </div>
          </div>

          <div className="text-center max-w-2xl px-2">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white print:text-black">
              {challenge.title}
            </h1>
            {challenge.subtitle && (
              <p className="text-xs sm:text-sm font-semibold text-amber-400 tracking-wide mt-0.5 print:text-zinc-700">
                {challenge.subtitle}
              </p>
            )}
            <div className="mt-2.5 inline-block max-w-full">
              <span className="inline-block max-w-full px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wider uppercase bg-indigo-600 text-white border border-white/20 leading-snug">
                {challenge.badgeText || `${challenge.durationDays} Days • Focused Study`}
              </span>
            </div>
          </div>

          <div className="text-center md:text-right flex items-center md:flex-col gap-2 md:gap-1">
            <div className="w-10 h-10 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-rose-400 mx-auto">
              <Target size={18} />
            </div>
            <div>
              <p className="font-serif italic text-xs font-bold text-rose-300 print:text-black">
                {challenge.goalBadge || "Dream Big..."}
              </p>
              <p className="text-[11px] font-black tracking-tight text-zinc-100 uppercase print:text-zinc-700">
                and Achieve It!
              </p>
            </div>
          </div>
        </div>

        {/* Phase Ribbon with Phase-Wise Progress % */}
        {challenge.tracks && challenge.tracks.length > 0 && !focusDayMode && (
          <div className="py-1 overflow-x-auto no-scrollbar">
            <div className="flex items-center justify-start lg:justify-center gap-2 sm:gap-3 min-w-max px-1">
              {challenge.tracks.map((track, idx) => {
                const isSelected = selectedPhase === track.name;
                const stats = phaseProgressMap[track.name] || { done: 0, total: 0 };
                const phasePct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
                return (
                  <React.Fragment key={idx}>
                    <button
                      onClick={() => setSelectedPhase(isSelected ? "all" : track.name)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                        isSelected
                          ? "bg-[#1C202C] border-indigo-400 text-white"
                          : "bg-[#11131C] border-white/[0.08] text-zinc-300 hover:border-white/[0.2]"
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center text-xs font-black text-black shrink-0"
                        style={{ backgroundColor: track.color || "#3B82F6" }}
                      >
                        {track.badge || idx + 1}
                      </span>
                      <span>{track.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-emerald-300">
                        {phasePct}%
                      </span>
                    </button>
                    {idx < challenge.tracks.length - 1 && (
                      <span className="text-zinc-600 font-bold text-sm select-none">❯</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {selectedPhase !== "all" && !focusDayMode && (
          <div className="flex items-center justify-between px-4 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs">
            <span className="text-indigo-300">
              Showing phase: <strong>{selectedPhase}</strong>
            </span>
            <button
              onClick={() => setSelectedPhase("all")}
              className="text-xs text-zinc-400 hover:text-white underline font-medium cursor-pointer"
            >
              Show All Phases
            </button>
          </div>
        )}

        {/* DAY-WISE TASK CARDS GRID (or single centered card in Focus Day Mode) */}
        <div
          className={
            focusDayMode
              ? "max-w-2xl mx-auto"
              : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4"
          }
        >
          {filteredDays.map((day) => {
            const isCompleted = day.isDayCompleted;
            const completedCount = day.subTasks.filter((t) => t.completed).length;
            const totalCount = day.subTasks.length;
            const hasPending = completedCount < totalCount;
            const cleanDayTitle = day.title.replace(/^Day\s*\d+\s*[–-]\s*/i, "");

            return (
              <div
                id={`roadmap-day-${day.dayNumber}`}
                key={day.dayNumber}
                className={`group relative rounded-xl transition-all duration-200 border flex flex-col justify-between overflow-hidden shadow-md print:border-zinc-300 print:bg-white ${
                  isCompleted
                    ? "bg-[#0F1A17] border-emerald-500/40"
                    : "bg-[#10121A] hover:bg-[#131622] border-white/[0.09]"
                }`}
              >
                <div>
                  {/* Card Header Bar */}
                  <div
                    className="px-3 py-2 border-b flex items-center justify-between gap-1 text-xs font-bold"
                    style={{
                      backgroundColor: `${day.phaseColor || "#3B82F6"}18`,
                      borderColor: `${day.phaseColor || "#3B82F6"}40`,
                      color: day.phaseColor || "#93C5FD"
                    }}
                  >
                    {editingDayTitle?.dayNumber === day.dayNumber ? (
                      <input
                        type="text"
                        value={editingDayTitle.title}
                        onChange={(e) => setEditingDayTitle({ ...editingDayTitle, title: e.target.value })}
                        onBlur={handleSaveDayTitle}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveDayTitle();
                          if (e.key === "Escape") setEditingDayTitle(null);
                        }}
                        className="flex-1 bg-[#08090C] border border-indigo-400 rounded px-1.5 py-0.5 text-[11px] text-white focus:outline-none"
                        autoFocus
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 truncate min-w-0 flex-1">
                        <span className="font-mono uppercase text-[11px] font-black shrink-0">
                          Day {day.dayNumber}
                        </span>
                        <span className="text-zinc-500 font-normal">•</span>
                        <span className="truncate text-zinc-200 font-bold text-[11.5px] print:text-black" title={day.title}>
                          {cleanDayTitle}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingDayTitle({ dayNumber: day.dayNumber, title: cleanDayTitle })}
                        className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 text-zinc-400 hover:text-white p-0.5 print:hidden cursor-pointer"
                        title="Edit Day Title"
                      >
                        <Edit3 size={10} />
                      </button>
                      {isCompleted && (
                        <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/40">
                          DONE
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Sub-tasks Checklist */}
                  <div className="p-3 space-y-2">
                    {day.subTasks.map((task) => {
                      const taskId = task.id || task._id;
                      const isEditingThis =
                        editingTask?.dayNumber === day.dayNumber && editingTask?.taskId === taskId;

                      if (isEditingThis) {
                        return (
                          <input
                            key={taskId}
                            type="text"
                            value={editingTask.text}
                            onChange={(e) => setEditingTask({ ...editingTask, text: e.target.value })}
                            onBlur={handleSaveTaskEdit}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSaveTaskEdit();
                              if (e.key === "Escape") setEditingTask(null);
                            }}
                            className="w-full px-2 py-1 rounded bg-[#08090C] border border-indigo-400 text-[11.5px] text-white focus:outline-none"
                            autoFocus
                          />
                        );
                      }

                      return (
                        <div
                          key={taskId}
                          onClick={() => handleToggleTask(day.dayNumber, taskId, task.completed)}
                          className={`group/task flex items-start justify-between gap-1.5 cursor-pointer p-1 rounded-md transition-colors select-none ${
                            task.completed
                              ? "text-zinc-500 line-through bg-white/[0.01]"
                              : "text-zinc-200 hover:text-white hover:bg-white/[0.04] print:text-black"
                          }`}
                        >
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            <div
                              className={`w-4 h-4 rounded mt-0.5 shrink-0 flex items-center justify-center transition-all ${
                                task.completed
                                  ? "bg-emerald-500 text-black shadow-sm"
                                  : "border border-white/30 bg-black/40 hover:border-indigo-400 print:border-zinc-500"
                              }`}
                            >
                              {task.completed && <Check size={11} strokeWidth={3.5} />}
                            </div>
                            <span className="text-[11.5px] leading-snug break-words">{task.text}</span>
                          </div>

                          <div className="flex items-center gap-0.5 opacity-70 sm:opacity-0 sm:group-hover/task:opacity-100 focus-within:opacity-100 shrink-0 print:hidden">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTask({ dayNumber: day.dayNumber, taskId, text: task.text });
                              }}
                              className="text-zinc-500 hover:text-indigo-300 p-0.5 cursor-pointer"
                              title="Edit task"
                            >
                              <Edit3 size={10} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSubTask(e, day.dayNumber, taskId)}
                              className="text-zinc-600 hover:text-rose-400 p-0.5 cursor-pointer"
                              title="Delete task"
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {/* Day Note Preview */}
                    {day.dayNote && (
                      <div
                        onClick={() => {
                          setNoteModalDay(day);
                          setNoteDraft(day.dayNote || "");
                        }}
                        className="p-2 rounded bg-amber-500/[0.07] border border-amber-500/20 text-[10.5px] text-amber-200 cursor-pointer print:border-zinc-300 print:text-zinc-700"
                      >
                        <span className="font-mono uppercase text-[9px] text-amber-400 block">Note</span>
                        {day.dayNote}
                      </div>
                    )}

                    {/* Inline Add Sub-Task & Day Controls */}
                    {addingDay === day.dayNumber ? (
                      <div className="pt-1 flex items-center gap-1 print:hidden">
                        <input
                          type="text"
                          value={newTaskText}
                          onChange={(e) => setNewTaskText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddSubTask(day.dayNumber);
                            if (e.key === "Escape") {
                              setAddingDay(null);
                              setNewTaskText("");
                            }
                          }}
                          placeholder="New task..."
                          className="flex-1 min-w-0 px-2 py-1 rounded bg-[#08090C] border border-indigo-500/40 text-[11px] text-zinc-100 focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSubTask(day.dayNumber)}
                          className="px-2 py-1 rounded bg-indigo-600 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    ) : (
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-1.5 print:hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setAddingDay(day.dayNumber);
                            setNewTaskText("");
                          }}
                          className="text-[10px] font-mono text-zinc-500 hover:text-indigo-400 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={10} /> Task
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNoteModalDay(day);
                            setNoteDraft(day.dayNote || "");
                          }}
                          className="text-[10px] font-mono text-zinc-500 hover:text-amber-400 flex items-center gap-1 cursor-pointer"
                          title="Add / Edit Day Learning Note"
                        >
                          <MessageSquare size={10} /> Note
                        </button>
                        <button
                          type="button"
                          onClick={() => openLinkModal(day)}
                          className="text-[10px] font-mono text-zinc-500 hover:text-emerald-400 flex items-center gap-1 cursor-pointer"
                          title="Link Study Doc or Interview Set"
                        >
                          <Link2 size={10} /> Link
                        </button>
                        {hasPending && (
                          <button
                            type="button"
                            onClick={(e) => handleCarryForward(e, day.dayNumber)}
                            className="text-[10px] font-mono text-zinc-500 hover:text-cyan-400 flex items-center gap-1 cursor-pointer"
                            title={`Move pending tasks to Day ${day.dayNumber + 1}`}
                          >
                            <FastForward size={10} /> +1d
                          </button>
                        )}
                      </div>
                    )}

                    {/* Linked Study / Interview Quick Buttons */}
                    {(day.linkedDocId || day.linkedInterviewSetId) && (
                      <div className="flex flex-wrap gap-1 pt-1 print:hidden">
                        {day.linkedDocId && (
                          <button
                            type="button"
                            onClick={() => navigate(`/document/${day.linkedDocId}`)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono hover:bg-emerald-500/25 cursor-pointer"
                          >
                            <BookOpen size={10} /> Open Doc
                          </button>
                        )}
                        {day.linkedInterviewSetId && (
                          <button
                            type="button"
                            onClick={() => navigate(`/interview/${day.linkedInterviewSetId}`)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[10px] font-mono hover:bg-indigo-500/25 cursor-pointer"
                          >
                            <Mic size={10} /> Mock Q&A
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Day Card Footer */}
                <div className="px-3 pb-2 pt-1 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-zinc-500">
                  <span className="truncate max-w-[110px] text-zinc-400">{day.phase}</span>
                  <span className="font-mono">
                    {completedCount}/{totalCount}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* BOTTOM 4-BOX WIDGETS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/[0.08] print:border-zinc-300">
          <div className="rounded-xl bg-[#0D1017] border border-amber-500/25 p-4 space-y-3 print:bg-white print:border-zinc-300">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wide print:text-black">
              <Clock size={15} />
              <span>Daily Schedule</span>
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              {(challenge.dailySchedule || []).map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col xs:flex-row xs:items-start justify-between gap-1 xs:gap-2 p-1.5 rounded bg-black/30 border border-white/[0.04] print:bg-zinc-50 print:border-zinc-200"
                >
                  <span className="text-amber-400 font-bold shrink-0 print:text-black">{item.timeSlot}</span>
                  <span className="text-zinc-300 text-left xs:text-right print:text-zinc-700">{item.activity}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1017] border border-emerald-500/25 p-4 space-y-3 print:bg-white print:border-zinc-300">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wide print:text-black">
              <Lightbulb size={15} />
              <span>Pro Tips</span>
            </div>
            <ul className="space-y-2 text-[11.5px] text-zinc-300 print:text-zinc-800">
              {(challenge.proTips || []).map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-emerald-400 shrink-0 font-bold">✓</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#0D1017] border border-cyan-500/25 p-4 space-y-3 print:bg-white print:border-zinc-300">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-wide print:text-black">
              <Wrench size={15} />
              <span>Recommended Tools</span>
            </div>
            <div className="space-y-2 text-[11.5px]">
              {(challenge.recommendedTools || []).map((tool, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-cyan-400 font-bold shrink-0">❖</span>
                  <div>
                    <span className="font-bold text-zinc-100 print:text-black">{tool.name}</span>
                    <span className="text-zinc-400 print:text-zinc-700"> – {tool.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1017] border border-purple-500/25 p-4 space-y-3 print:bg-white print:border-zinc-300">
            <div className="flex items-center gap-2 text-purple-300 font-bold text-xs uppercase tracking-wide print:text-black">
              <Trophy size={15} />
              <span>Your Goal</span>
            </div>
            <ul className="space-y-2 text-[11.5px] text-zinc-300 print:text-zinc-800">
              {(challenge.goals || []).map((goal, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-purple-400 shrink-0 font-bold">✓</span>
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Banner */}
        <div className="rounded-xl bg-gradient-to-r from-indigo-900/50 via-purple-900/50 to-indigo-900/50 border border-indigo-400/25 p-3 text-center print:bg-zinc-100 print:border-zinc-300">
          <p className="text-xs sm:text-sm font-bold tracking-wide text-amber-300 print:text-black">
            {challenge.motivationalQuote}
          </p>
        </div>
      </div>

      {/* Day Learning Note Modal */}
      <Modal
        isOpen={!!noteModalDay}
        onClose={() => setNoteModalDay(null)}
        title={noteModalDay ? `Day ${noteModalDay.dayNumber} — Learning Note` : "Day Note"}
        icon={MessageSquare}
        description="Log key takeaways, blockers, or concepts to revise for this day"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setNoteModalDay(null)}>
              Cancel
            </Button>
            <Button variant="indigo" size="sm" icon={Save} onClick={handleSaveDayNote}>
              Save Note
            </Button>
          </>
        }
      >
        <textarea
          rows={4}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="e.g. Practiced JWT auth middleware; need to revise MongoDB aggregation $lookup..."
          className="w-full p-3 rounded-md bg-[#08090C] border border-white/[0.1] text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
        />
      </Modal>

      {/* Add Custom Day Modal */}
      <Modal
        isOpen={addDayModalOpen}
        onClose={() => setAddDayModalOpen(false)}
        title="Add New Roadmap Day"
        icon={Plus}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAddDayModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-roadmap-day-form" variant="indigo" size="sm">
              Add Day
            </Button>
          </>
        }
      >
        <form id="add-roadmap-day-form" onSubmit={handleAddNewDay} className="space-y-3">
          <Input
            label="Day Title"
            value={newDayTitle}
            onChange={(e) => setNewDayTitle(e.target.value)}
            placeholder="e.g. System Design Revision"
            required
          />
          <Input
            label="Phase / Track (Optional)"
            value={newDayPhase}
            onChange={(e) => setNewDayPhase(e.target.value)}
            placeholder={challenge.tracks?.[0]?.name || "General"}
          />
          <Input
            label="First Task (Optional)"
            value={newDayTask}
            onChange={(e) => setNewDayTask(e.target.value)}
            placeholder="e.g. Review caching & rate limiting patterns"
          />
        </form>
      </Modal>

      {/* Link Study Document / Interview Set to Day Modal */}
      <Modal
        isOpen={!!linkingDay}
        onClose={() => setLinkingDay(null)}
        title={linkingDay ? `Link Resources — Day ${linkingDay.dayNumber}` : "Link Resources"}
        icon={Link2}
        description="Connect a Library document or Interview Q&A set directly to this roadmap day"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setLinkingDay(null)}>
              Cancel
            </Button>
            <Button variant="indigo" size="sm" loading={savingLink} onClick={handleSaveDayLinks}>
              Save Links
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Linked Library Document"
            value={linkDocId}
            onChange={(e) => setLinkDocId(e.target.value)}
            options={[
              { value: "", label: "None" },
              ...libDocs.map((d) => ({ value: d._id, label: d.title }))
            ]}
          />
          <Select
            label="Linked Interview Q&A Set"
            value={linkSetId}
            onChange={(e) => setLinkSetId(e.target.value)}
            options={[
              { value: "", label: "None" },
              ...intSets.map((s) => ({ value: s._id, label: s.title }))
            ]}
          />
        </div>
      </Modal>
    </div>
  );
};

export default ChallengeViewPage;
