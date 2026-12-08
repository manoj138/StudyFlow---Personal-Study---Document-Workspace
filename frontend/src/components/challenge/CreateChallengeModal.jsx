import React, { useState, useEffect } from "react";
import {
  Sparkles,
  UploadCloud,
  FileText,
  Calendar,
  BookOpen,
  CheckCircle2,
  Layers
} from "lucide-react";
import {
  createChallengeFromPrompt,
  createChallengeFromFile,
  createChallengeFromDocument,
  seedDemoRoadmap
} from "../../services/challengeService";
import { getDocuments } from "../../services/documentService";
import {
  Modal,
  Button,
  Input,
  Textarea,
  Select
} from "../ui";

export const CreateChallengeModal = ({ isOpen, onClose, onCreated }) => {
  const [activeTab, setActiveTab] = useState("prompt"); // "prompt" | "file" | "library"
  const [prompt, setPrompt] = useState("");
  const [syllabusText, setSyllabusText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [libraryDocs, setLibraryDocs] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState("");
  const [durationDays, setDurationDays] = useState(30);
  const [customDays, setCustomDays] = useState("");
  const [dailyHours, setDailyHours] = useState(4);
  const [targetGoal, setTargetGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    getDocuments()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setLibraryDocs(res.data);
          if (res.data[0]?._id && !selectedDocId) {
            setSelectedDocId(res.data[0]._id);
          }
        }
      })
      .catch(() => {});
  }, [isOpen]);

  const dayPresets = [7, 14, 30, 45, 60];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const finalDays = customDays ? parseInt(customDays, 10) : durationDays;
    if (!finalDays || finalDays < 1) {
      setError("Please specify a valid number of days (at least 1).");
      return;
    }

    setLoading(true);
    try {
      let result;

      if (activeTab === "prompt") {
        if (!prompt.trim() && !syllabusText.trim()) {
          setError("Please enter a challenge topic or paste your syllabus content.");
          setLoading(false);
          return;
        }
        const combinedPrompt = syllabusText.trim()
          ? `${prompt.trim()}\n\nDetailed Syllabus:\n${syllabusText.trim()}`
          : prompt.trim();

        result = await createChallengeFromPrompt({
          prompt: combinedPrompt,
          durationDays: finalDays,
          dailyHours,
          targetGoal: targetGoal.trim()
        });
      } else if (activeTab === "file") {
        if (!selectedFile) {
          setError("Please select a .pdf, .md, .txt, or .docx file.");
          setLoading(false);
          return;
        }
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("durationDays", finalDays);
        formData.append("dailyHours", dailyHours);
        if (targetGoal.trim()) formData.append("targetGoal", targetGoal.trim());
        if (prompt.trim()) formData.append("title", prompt.trim());

        result = await createChallengeFromFile(formData);
      } else {
        if (!selectedDocId) {
          setError("Please select a document from your Library.");
          setLoading(false);
          return;
        }
        result = await createChallengeFromDocument({
          documentId: selectedDocId,
          durationDays: finalDays,
          dailyHours,
          targetGoal: targetGoal.trim(),
          title: prompt.trim()
        });
      }

      if (result?.success) {
        onCreated(result.roadmap);
        onClose();
      } else {
        setError(result?.error || "Failed to generate roadmap challenge.");
      }
    } catch (err) {
      console.error("Create challenge error:", err);
      setError(
        err.response?.data?.error ||
          err.message ||
          "An unexpected error occurred while generating your roadmap."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemo = async () => {
    try {
      setLoading(true);
      setError("");
      const result = await seedDemoRoadmap();
      if (result?.success) {
        onCreated(result.roadmap);
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load demo roadmap.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Study Challenge Roadmap"
      icon={Sparkles}
      description="Generate an interactive day-by-day plan from a prompt, syllabus file, or Library document"
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-challenge-form"
            variant="indigo"
            size="sm"
            icon={Sparkles}
            loading={loading}
          >
            Generate Roadmap
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Quick 30-Day Template Strip */}
        <div className="p-3 rounded-lg bg-[#08090C] border border-indigo-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <Layers size={14} className="text-indigo-400 shrink-0" />
            <span>Start fast with the complete 30-Day Full Stack Developer template</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleLoadDemo}
            disabled={loading}
          >
            Load 30-Day Template
          </Button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-md font-mono">
            {error}
          </div>
        )}

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#08090C] rounded-lg border border-white/[0.08] text-xs">
          {[
            { id: "prompt", label: "Prompt / Topic", icon: Sparkles },
            { id: "file", label: "Upload File", icon: UploadCloud },
            { id: "library", label: "From Library Doc", icon: BookOpen }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2 rounded-md font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-[#1C202C] text-white border border-white/[0.12] font-semibold"
                    : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                }`}
              >
                <Icon size={13} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form id="create-challenge-form" onSubmit={handleSubmit} className="space-y-4">
          {activeTab === "prompt" && (
            <>
              <Input
                label="Challenge Topic / Role Name *"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. MERN Stack + DSA + System Design 30-Day Plan"
              />
              <Textarea
                label="Custom Syllabus or Notes (Optional)"
                rows={4}
                value={syllabusText}
                onChange={(e) => setSyllabusText(e.target.value)}
                placeholder="Paste modules, topics, or syllabus points you want covered..."
              />
            </>
          )}

          {activeTab === "file" && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center border border-dashed border-white/[0.14] hover:border-indigo-500/50 rounded-lg p-5 bg-[#08090C] cursor-pointer transition-colors">
                <FileText size={22} className="text-indigo-400 mb-2" />
                {selectedFile ? (
                  <div className="text-center">
                    <p className="text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5">
                      <CheckCircle2 size={14} />
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      {(selectedFile.size / 1024).toFixed(1)} KB • Click to replace
                    </p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-xs font-medium text-zinc-200">
                      Click to upload syllabus (.pdf, .md, .txt, .docx)
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1">Max 25 MB</p>
                  </div>
                )}
                <input
                  type="file"
                  accept=".pdf,.md,.txt,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <Input
                label="Custom Challenge Title (Optional)"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Node.js & Databases 15-Day Sprint"
              />
            </div>
          )}

          {activeTab === "library" && (
            <div className="space-y-3">
              <Select
                label="Choose Library Study Document"
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                options={
                  libraryDocs.length > 0
                    ? libraryDocs.map((d) => ({ value: d._id, label: d.title }))
                    : [{ value: "", label: "No documents in Library yet" }]
                }
              />
              <p className="text-[11px] text-zinc-400">
                Every generated day in this roadmap will be automatically linked to this document for 1-click study.
              </p>
              <Input
                label="Custom Roadmap Title (Optional)"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Leave blank to auto-name from document"
              />
            </div>
          )}

          {/* Target Duration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Calendar size={12} className="text-indigo-400" />
                <span>Duration (Days)</span>
              </label>
              <span className="text-xs font-mono font-semibold text-indigo-400">
                {customDays ? `${customDays} Days` : `${durationDays} Days`}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {dayPresets.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setDurationDays(days);
                    setCustomDays("");
                  }}
                  className={`py-1.5 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                    !customDays && durationDays === days
                      ? "bg-[#1C202C] border-indigo-500 text-white font-semibold"
                      : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {days}d
                </button>
              ))}
              <input
                type="number"
                min="1"
                max="365"
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
                placeholder="Custom"
                className="py-1.5 px-2 rounded-md text-xs font-mono text-center bg-[#08090C] border border-white/[0.08] text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Daily Hours & Goal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Daily Study Commitment"
              value={dailyHours}
              onChange={(e) => setDailyHours(parseInt(e.target.value, 10))}
              options={[
                { value: 2, label: "2 Hours / day (Moderate)" },
                { value: 4, label: "4 Hours / day (Focused Study)" },
                { value: 6, label: "6 Hours / day (Intensive)" },
                { value: 8, label: "8 Hours / day (Full-time Sprint)" }
              ]}
            />
            <Input
              label="Dream Role / Target Goal"
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              placeholder="e.g. Full Stack MERN Developer"
            />
          </div>
        </form>
      </div>
    </Modal>
  );
};
