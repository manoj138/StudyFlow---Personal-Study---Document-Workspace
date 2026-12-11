import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  getDocuments,
  uploadDocument,
  importYouTubeDocument,
  deleteDocument,
  getFormatPrompts,
  updateFormatPrompt,
  resetFormatPrompt
} from "../services/documentService";
import API from "../services/api";
import {
  Upload,
  BookOpen,
  LayoutGrid,
  List,
  AlertCircle,
  FileText,
  Youtube,
  Trash2,
  ArrowRight,
  Sparkles,
  CloudUpload,
  CheckCircle2,
  Copy,
  Check,
  FolderPlus,
  Plus,
  Wand2,
  RotateCcw,
  Save
} from "lucide-react";
import {
  Button,
  Card,
  Badge,
  PageHeader,
  SegmentedTabs,
  SearchInput,
  Select,
  Modal,
  Input,
  Textarea,
  ProgressBar,
  EmptyState,
  ConfirmModal
} from "../components/ui";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import { VideoCard } from "../components/common/VideoCard";
import { DocumentCard } from "../components/common/DocumentCard";
import { useToast } from "../context/ToastContext";

export const LibraryPage = () => {
  const [searchParams] = useSearchParams();
  const urlSubjectId = searchParams.get("subjectId") || "";

  const [documents, setDocuments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(urlSubjectId);
  const [viewMode, setViewMode] = useState("grid"); // "grid" or "list"
  const [libraryCategory, setLibraryCategory] = useState("all"); // "all", "documents", "videos"
  const [readingStatus, setReadingStatus] = useState("all"); // "all", "unread", "in_progress", "completed"
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Per-File-Type Format Prompts Manager State (.md, .txt, .docx, .pdf)
  const [formatPrompts, setFormatPrompts] = useState({});
  const [activePromptTab, setActivePromptTab] = useState("md"); // "md" | "txt" | "docx" | "pdf"
  const [promptDraftText, setPromptDraftText] = useState("");
  const [showPromptsModal, setShowPromptsModal] = useState(false);
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [resettingPrompt, setResettingPrompt] = useState(false);
  const [copiedPromptType, setCopiedPromptType] = useState("");
  const [generateFlashcards, setGenerateFlashcards] = useState(false);

  // Track Manager Modal State
  const [showTrackModal, setShowTrackModal] = useState(false);
  const [newTrackName, setNewTrackName] = useState("");
  const [newTrackColor, setNewTrackColor] = useState("#6366F1");
  const [savingTrack, setSavingTrack] = useState(false);

  useEffect(() => {
    if (urlSubjectId) {
      setSelectedSubject(urlSubjectId);
    }
  }, [urlSubjectId]);

  // Upload form state
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // YouTube Import state
  const [showYouTubeModal, setShowYouTubeModal] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [ytCustomTitle, setYtCustomTitle] = useState("");
  const [ytLanguageMode, setYtLanguageMode] = useState("english");
  const [ytShowCustomInput, setYtShowCustomInput] = useState(false);
  const [ytCustomNotes, setYtCustomNotes] = useState("");
  const [ytImporting, setYtImporting] = useState(false);
  const [ytError, setYtError] = useState("");

  const navigate = useNavigate();
  const { toast } = useToast();
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleOpenUploadModal = () => {
    setUploadError("");
    if (subjects.length > 0 && !subjectId) {
      setSubjectId(subjects[0]._id);
    }
    setShowUploadModal(true);
  };

  const handleOpenYouTubeModal = () => {
    setYtError("");
    if (subjects.length > 0 && !subjectId) {
      setSubjectId(subjects[0]._id);
    }
    setShowYouTubeModal(true);
  };

  const handleYouTubeSubmit = async (e) => {
    e.preventDefault();
    if (!youtubeUrl.trim()) {
      setYtError("Please enter a valid YouTube video URL.");
      return;
    }
    if (!subjectId) {
      setYtError("Please select a subject track first.");
      return;
    }

    setYtError("");
    setYtImporting(true);

    try {
      const res = await importYouTubeDocument({
        youtubeUrl,
        subjectId,
        customTitle: ytCustomTitle,
        customNotes: ytCustomNotes,
        languageMode: ytLanguageMode
      });

      if (res.success) {
        setDocuments([res.data, ...documents]);
        setShowYouTubeModal(false);
        setYoutubeUrl("");
        setYtCustomTitle("");
        setYtCustomNotes("");
        setYtShowCustomInput(false);
        navigate(`/document/${res.data._id}`);
      }
    } catch (err) {
      setYtError(err.response?.data?.error || "Failed to import YouTube video.");
    } finally {
      setYtImporting(false);
    }
  };

  useEffect(() => {
    getFormatPrompts()
      .then((res) => {
        if (res?.success && res.prompts) {
          setFormatPrompts(res.prompts);
          setPromptDraftText(res.prompts[activePromptTab]?.promptText || "");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (formatPrompts[activePromptTab]) {
      setPromptDraftText(formatPrompts[activePromptTab].promptText || "");
    }
  }, [activePromptTab, formatPrompts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLibraryData();
    }, search ? 280 : 0);
    return () => clearTimeout(timer);
  }, [search, selectedSubject]);

  const fetchLibraryData = async () => {
    try {
      const [docsRes, subjRes] = await Promise.all([
        getDocuments({ search, subjectId: selectedSubject }),
        API.get("/subjects")
      ]);

      if (docsRes.success) setDocuments(docsRes.data);
      if (subjRes.data.success) {
        const subjs = subjRes.data.data;
        setSubjects(subjs);
        if (subjs.length > 0 && !subjectId) {
          setSubjectId(subjs[0]._id);
        }
      }
    } catch (err) {
      console.error("Failed to load library:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const syncPromptTabFromFile = (selectedFile) => {
    const ext = selectedFile?.name?.split(".").pop()?.toLowerCase();
    if (ext && ["md", "txt", "docx", "pdf"].includes(ext)) {
      setActivePromptTab(ext);
    }
  };

  const uploadCloseTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (uploadCloseTimerRef.current) clearTimeout(uploadCloseTimerRef.current);
    };
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      syncPromptTabFromFile(droppedFile);
      const nameWithoutExt = droppedFile.name.replace(/\.[^/.]+$/, "");
      setTitle(nameWithoutExt);
      setUploadError("");
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      syncPromptTabFromFile(selectedFile);
      const nameWithoutExt = selectedFile.name.replace(/\.[^/.]+$/, "");
      setTitle(nameWithoutExt);
      setUploadError("");
    }
    e.target.value = "";
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError("Please choose or drag a document file (.pdf, .docx, .txt, .md) first.");
      return;
    }
    if (!subjectId) {
      setUploadError("Please select a subject track.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadProgress(20);

    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => (prev >= 90 ? prev : prev + 15));
    }, 200);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title || file.name);
    formData.append("subjectId", subjectId);
    formData.append("generateFlashcards", String(generateFlashcards));

    try {
      await uploadDocument(formData);
      clearInterval(progressInterval);
      setUploadProgress(100);
      toast.success("Document uploaded & parsed cleanly!");
      if (uploadCloseTimerRef.current) clearTimeout(uploadCloseTimerRef.current);
      uploadCloseTimerRef.current = setTimeout(() => {
        setShowUploadModal(false);
        setFile(null);
        setTitle("");
        setUploadProgress(0);
        setUploading(false);
        fetchLibraryData();
      }, 400);
    } catch (err) {
      clearInterval(progressInterval);
      setUploading(false);
      setUploadProgress(0);
      setUploadError(err.response?.data?.error || "Failed to upload document.");
    }
  };

  const handleDelete = (id, e) => {
    e?.stopPropagation?.();
    setDeleteTargetId(id);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      setDeleting(true);
      await deleteDocument(deleteTargetId);
      setDocuments((prev) => prev.filter((doc) => doc._id !== deleteTargetId));
      toast.success("Document deleted from library.");
      setDeleteTargetId(null);
    } catch (err) {
      console.error("Failed to delete document:", err);
      toast.error(err.response?.data?.error || "Failed to delete document.");
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyFilePrompt = async (ft) => {
    const text = formatPrompts[ft]?.promptText || "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPromptType(ft);
      toast.success(`Copied .${ft.toUpperCase()} formatting prompt!`);
      setTimeout(() => setCopiedPromptType(""), 2000);
    } catch {
      toast.error("Could not copy prompt.");
    }
  };

  const handleSaveFilePrompt = async () => {
    if (!promptDraftText.trim()) {
      toast.error("Prompt cannot be empty.");
      return;
    }
    try {
      setSavingPrompt(true);
      const res = await updateFormatPrompt(activePromptTab, promptDraftText.trim());
      if (res?.success && res.prompts) {
        setFormatPrompts(res.prompts);
        toast.success(res.message || `Saved .${activePromptTab.toUpperCase()} prompt!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not save prompt.");
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleResetFilePrompt = async () => {
    try {
      setResettingPrompt(true);
      const res = await resetFormatPrompt(activePromptTab);
      if (res?.success && res.prompts) {
        setFormatPrompts(res.prompts);
        setPromptDraftText(res.prompts[activePromptTab]?.promptText || "");
        toast.success(res.message || "Reset to StudyFlow default.");
      }
    } catch (err) {
      toast.error("Could not reset prompt.");
    } finally {
      setResettingPrompt(false);
    }
  };

  const handleCreateTrack = async (e) => {
    e.preventDefault();
    if (!newTrackName.trim()) return;
    try {
      setSavingTrack(true);
      const res = await API.post("/subjects", {
        name: newTrackName.trim(),
        color: newTrackColor
      });
      if (res.data?.success && res.data.data) {
        setSubjects((prev) => [res.data.data, ...prev]);
        setSubjectId(res.data.data._id);
        setNewTrackName("");
        toast.success(`Track "${res.data.data.name}" created.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not create track.");
    } finally {
      setSavingTrack(false);
    }
  };

  const handleDeleteTrack = async (trackId) => {
    try {
      await API.delete(`/subjects/${trackId}`);
      setSubjects((prev) => prev.filter((s) => s._id !== trackId));
      if (selectedSubject === trackId) setSelectedSubject("");
      toast.success("Subject track deleted.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not delete track.");
    }
  };

  const getFormatBadge = (filename, fileType) => {
    const type = (fileType || "").toLowerCase();
    if (type === "youtube") return { label: "YOUTUBE", variant: "danger" };
    if (type === "pdf" || filename?.toLowerCase().endsWith(".pdf")) return { label: "PDF", variant: "danger" };
    if (type === "docx" || type === "doc" || filename?.toLowerCase().endsWith(".docx") || filename?.toLowerCase().endsWith(".doc")) return { label: "DOCX", variant: "accent" };
    if (type === "md" || filename?.toLowerCase().endsWith(".md")) return { label: "MD", variant: "neutral" };
    if (type === "txt" || filename?.toLowerCase().endsWith(".txt")) return { label: "TXT", variant: "warning" };
    return { label: type ? type.toUpperCase() : "DOC", variant: "neutral" };
  };

  const filteredDocs = documents.filter((d) => {
    if (libraryCategory === "documents" && d.fileType === "youtube") return false;
    if (libraryCategory === "videos" && d.fileType !== "youtube") return false;
    const pct = Math.round(d.progress?.completionPercentage || 0);
    if (readingStatus === "unread" && pct > 0) return false;
    if (readingStatus === "in_progress" && (pct === 0 || pct >= 95)) return false;
    if (readingStatus === "completed" && pct < 95) return false;
    return true;
  });

  const categoryTabs = [
    {
      id: "all",
      label: "All Items",
      count: documents.length
    },
    {
      id: "documents",
      label: "Documents",
      count: documents.filter((d) => d.fileType !== "youtube").length,
      icon: FileText
    },
    {
      id: "videos",
      label: "Video Notes",
      count: documents.filter((d) => d.fileType === "youtube").length,
      icon: Youtube
    }
  ];

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto font-sans">
      {/* Page Command Strip */}
      <PageHeader
        breadcrumb="STUDYFLOW // DOCUMENT WORKSPACE"
        title="Document Library"
        description="Technical PDFs, documentation, and interactive study modules synchronized with your interview prep."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Wand2}
              onClick={() => setShowPromptsModal(true)}
            >
              Format Prompts
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={FolderPlus}
              onClick={() => setShowTrackModal(true)}
            >
              Manage Tracks
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Youtube}
              onClick={handleOpenYouTubeModal}
            >
              Import Video
            </Button>
            <Button
              variant="indigo"
              size="sm"
              icon={Upload}
              onClick={handleOpenUploadModal}
            >
              Upload Document
            </Button>
          </div>
        }
      />

      {/* Unified Search & Filter Command Strip */}
      <div className="bg-[#0E1015] p-2.5 rounded-lg border border-white/[0.08] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <SegmentedTabs
          tabs={categoryTabs}
          activeTab={libraryCategory}
          onChange={setLibraryCategory}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:flex-initial justify-end">
          <div className="w-full sm:w-64">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search documents by title..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:w-36">
              <Select
                value={readingStatus}
                onChange={(e) => setReadingStatus(e.target.value)}
                options={[
                  { value: "all", label: "All Progress" },
                  { value: "unread", label: "Unread (0%)" },
                  { value: "in_progress", label: "In Progress" },
                  { value: "completed", label: "Completed" }
                ]}
              />
            </div>

            <div className="flex-1 sm:w-44">
              <Select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                <option value="">All Subjects</option>
                {subjects.map((subj) => (
                  <option key={subj._id} value={subj._id}>
                    {subj.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center bg-zinc-900 p-0.5 rounded-md border border-zinc-800 shrink-0">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                icon={LayoutGrid}
                onClick={() => setViewMode("grid")}
                className="h-8 w-8 sm:h-7 sm:w-7 p-0"
                title="Grid View"
              />
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="sm"
                icon={List}
                onClick={() => setViewMode("list")}
                className="h-8 w-8 sm:h-7 sm:w-7 p-0"
                title="List View"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Document Grid / List */}
      {loading ? (
        <DocumentScannerLoader message="Loading Study Library Materials..." fullScreen={false} />
      ) : filteredDocs.length === 0 ? (
        <EmptyState
          icon={libraryCategory === "videos" ? Youtube : FileText}
          title={libraryCategory === "videos" ? "No video notes found" : "No documents found"}
          description={
            search || selectedSubject
              ? "No study materials match your search filters."
              : "Upload PDF or DOCX files to start interactive reading and active recall."
          }
          actionLabel={libraryCategory === "videos" ? "Import Video" : "Upload Document"}
          actionIcon={libraryCategory === "videos" ? Youtube : Upload}
          actionVariant="indigo"
          onAction={libraryCategory === "videos" ? handleOpenYouTubeModal : handleOpenUploadModal}
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDocs.map((doc) => {
            if (doc.fileType === "youtube") {
              return (
                <VideoCard
                  key={doc._id}
                  document={doc}
                  onOpen={(docId) => navigate(`/document/${docId}`)}
                  onDelete={(docId) => handleDelete(docId)}
                />
              );
            }

            return (
              <DocumentCard
                key={doc._id}
                document={doc}
                onOpen={(docId) => navigate(`/document/${docId}`)}
                onDelete={(docId) => handleDelete(docId)}
              />
            );
          })}
        </div>
      ) : (
        /* List View */
        <Card className="divide-y divide-zinc-800/80 overflow-hidden">
          {filteredDocs.map((doc) => {
            if (doc.fileType === "youtube") {
              return (
                <VideoCard
                  key={doc._id}
                  document={doc}
                  onOpen={(docId) => navigate(`/document/${docId}`)}
                  onDelete={(docId) => handleDelete(docId)}
                />
              );
            }

            const completion = Math.round(doc.progress?.completionPercentage || 0);
            const formatBadge = getFormatBadge(doc.fileName || doc.title || doc.fileType, doc.fileType);

            return (
              <div
                key={doc._id}
                onClick={() => navigate(`/document/${doc._id}`)}
                className="p-3.5 hover:bg-zinc-850/50 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 text-zinc-400">
                    <FileText size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className="text-[11px] font-mono text-zinc-400 truncate">
                        {doc.subjectId?.name || "General"}
                      </span>
                      <Badge variant={formatBadge.variant} size="sm">
                        .{formatBadge.label}
                      </Badge>
                    </div>
                    <h4 className="text-xs sm:text-sm font-semibold text-zinc-100 hover:text-white transition-colors break-words">
                      {doc.title}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-5 justify-between sm:justify-end">
                  <div className="w-28 sm:w-36 text-right">
                    <span className="text-[11px] font-mono text-zinc-500">{completion}% Read</span>
                    <ProgressBar value={completion} size="xs" variant={completion >= 95 ? "success" : "neutral"} className="mt-1" />
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={(e) => handleDelete(doc._id, e)}
                    title="Delete Document"
                    className="text-zinc-500 hover:text-rose-400 h-7 w-7 p-0"
                  />
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Upload Document Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => {
          setShowUploadModal(false);
          setFile(null);
          setTitle("");
          setUploadError("");
        }}
        title="Upload Study Document"
        icon={CloudUpload}
        description="PDF, DOCX, TXT, or MD study notes"
      >
        <div className="space-y-4">
          {uploadError && (
            <div className="p-3 rounded-md bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-center gap-2 font-mono">
              <AlertCircle size={14} className="shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {/* Drag and Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border border-dashed rounded-md p-6 text-center transition-colors cursor-pointer relative ${
                isDragging
                  ? "border-indigo-500 bg-indigo-500/10"
                  : file
                  ? "border-emerald-500/50 bg-emerald-500/5"
                  : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
              }`}
            >
              <input
                type="file"
                accept=".pdf,.txt,.docx,.md"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
              />

              {file ? (
                <div className="space-y-1.5 relative z-20">
                  <CheckCircle2 size={24} className="text-emerald-400 mx-auto" />
                  <div className="text-xs font-semibold text-zinc-100 truncate max-w-xs mx-auto">
                    {file.name}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                      setTitle("");
                    }}
                    className="text-[11px] font-mono text-rose-400 hover:text-rose-300 underline cursor-pointer"
                  >
                    Clear file
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <CloudUpload size={24} className="text-zinc-500 mx-auto" />
                  <p className="text-xs text-zinc-300 font-medium">
                    Drag and drop file here, or <span className="text-zinc-100 underline">browse</span>
                  </p>
                  <p className="text-[10px] font-mono text-zinc-500">
                    Supports PDF, DOCX, TXT, and Markdown
                  </p>
                </div>
              )}
            </div>

            <Select
              label="Subject Track"
              required
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              options={subjects.map((s) => ({ value: s._id, label: s.name }))}
            />

            <Input
              label="Document Title (Optional)"
              type="text"
              placeholder="e.g. Operating Systems Lecture 4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={generateFlashcards}
                onChange={(e) => setGenerateFlashcards(e.target.checked)}
                className="rounded border-zinc-700 bg-[#08090C] text-indigo-500 focus:ring-0"
              />
              <span>Also generate Revision Flashcards after upload</span>
            </label>

            {uploading && (
              <div className="space-y-1 pt-1">
                <ProgressBar
                  value={uploadProgress}
                  size="sm"
                  variant="accent"
                  showLabel
                  label="Parsing Content..."
                />
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-zinc-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowUploadModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="indigo"
                size="sm"
                loading={uploading}
                disabled={!file || !subjectId}
              >
                Upload Document
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* YouTube Import Modal */}
      <Modal
        isOpen={showYouTubeModal}
        onClose={() => setShowYouTubeModal(false)}
        title="Import YouTube Video"
        icon={Youtube}
        description="Extract video transcripts and create study modules"
      >
        <div className="space-y-4">
          {ytError && (
            <div className="p-3 rounded-md bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-center gap-2 font-mono">
              <AlertCircle size={14} className="shrink-0" />
              <span>{ytError}</span>
            </div>
          )}

          <form onSubmit={handleYouTubeSubmit} className="space-y-4">
            <Input
              label="YouTube Video URL"
              required
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
            />

            <Select
              label="Subject Track"
              required
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              options={subjects.map((s) => ({ value: s._id, label: s.name }))}
            />

            <Input
              label="Custom Title (Optional)"
              type="text"
              placeholder="e.g. Node.js Event Loop Deep Dive"
              value={ytCustomTitle}
              onChange={(e) => setYtCustomTitle(e.target.value)}
            />

            <Select
              label="AI Notes Language"
              value={ytLanguageMode}
              onChange={(e) => setYtLanguageMode(e.target.value)}
              options={[
                { value: "english", label: "English (Technical & Interview Ready)" },
                { value: "bilingual_marathi", label: "Bilingual (English + Simple Marathi)" }
              ]}
            />

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setYtShowCustomInput((prev) => !prev)}
                className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {ytShowCustomInput
                  ? "− Hide optional transcript / custom .md notes"
                  : "+ Optional: Paste Video Transcript or Custom .md Notes"}
              </button>
              {ytShowCustomInput && (
                <div className="mt-2">
                  <Textarea
                    rows={5}
                    placeholder="Paste YouTube transcript OR your own formatted Markdown (.md) notes here..."
                    value={ytCustomNotes}
                    onChange={(e) => setYtCustomNotes(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <p className="text-[10px] text-zinc-500 mt-1">
                    Leave blank to auto-fetch YouTube captions when available, or paste Markdown notes to render with CodeBlocks.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-zinc-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowYouTubeModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                size="sm"
                loading={ytImporting}
                disabled={!youtubeUrl || !subjectId}
              >
                Import Video
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Document"
        description="Are you sure you want to delete this document and its highlights/notes from your library?"
        confirmLabel="Delete Document"
      />

      {/* Subject Track Manager Modal */}
      <Modal
        isOpen={showTrackModal}
        onClose={() => setShowTrackModal(false)}
        title="Manage Subject Tracks"
        icon={FolderPlus}
        description="Organize your PDFs, notes, and videos by subject"
      >
        <div className="space-y-4">
          <form onSubmit={handleCreateTrack} className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="New Track Name"
                placeholder="e.g. System Design, JavaScript, SQL"
                value={newTrackName}
                onChange={(e) => setNewTrackName(e.target.value)}
              />
            </div>
            <input
              type="color"
              value={newTrackColor}
              onChange={(e) => setNewTrackColor(e.target.value)}
              className="h-9 w-10 rounded bg-[#08090C] border border-white/[0.1] p-1 cursor-pointer"
              title="Track color"
            />
            <Button type="submit" variant="indigo" size="sm" icon={Plus} loading={savingTrack}>
              Add
            </Button>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto pt-2 border-t border-white/[0.08]">
            {subjects.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-4">No subject tracks yet.</p>
            ) : (
              subjects.map((s) => (
                <div
                  key={s._id}
                  className="p-2.5 rounded-md bg-[#08090C] border border-white/[0.08] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.color || "#6366F1" }}
                    />
                    <span className="text-xs font-medium text-zinc-200 truncate">{s.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={() => handleDeleteTrack(s._id)}
                    className="text-zinc-500 hover:text-rose-400 h-7 w-7 p-0"
                    title="Delete Track"
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Per-File-Type Format Prompts Manager Modal (.MD / .TXT / .DOCX / .PDF) */}
      <Modal
        isOpen={showPromptsModal}
        onClose={() => setShowPromptsModal(false)}
        title="File-Specific Format Prompts"
        icon={Wand2}
        description="Manage & copy exact AI prompts for .md, .txt, .docx, and .pdf so every uploaded file matches StudyFlow's parser."
        maxWidth="max-w-2xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={RotateCcw}
              loading={resettingPrompt}
              onClick={handleResetFilePrompt}
            >
              Reset .{activePromptTab.toUpperCase()} Default
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={copiedPromptType === activePromptTab ? Check : Copy}
                onClick={() => handleCopyFilePrompt(activePromptTab)}
              >
                {copiedPromptType === activePromptTab ? "Copied!" : "Copy Prompt"}
              </Button>
              <Button
                type="button"
                variant="indigo"
                size="sm"
                icon={Save}
                loading={savingPrompt}
                onClick={handleSaveFilePrompt}
              >
                Save .{activePromptTab.toUpperCase()} Prompt
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* File Type Tabs */}
          <div className="grid grid-cols-4 gap-1.5 bg-[#08090C] p-1 rounded-lg border border-white/[0.08]">
            {["md", "txt", "docx", "pdf"].map((ft) => {
              const info = formatPrompts[ft];
              const isSelected = activePromptTab === ft;
              return (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setActivePromptTab(ft)}
                  className={`py-2 px-2 rounded-md text-xs font-mono transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    isSelected
                      ? "bg-[#1C202C] text-white font-semibold border border-indigo-500/40"
                      : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                  }`}
                >
                  <span>.{ft.toUpperCase()}</span>
                  {info?.isCustomized && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Customized" />
                  )}
                </button>
              );
            })}
          </div>

          {/* How StudyFlow Parses This File Type */}
          {formatPrompts[activePromptTab]?.parserRules?.length > 0 && (
            <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                How StudyFlow Parses .{activePromptTab.toUpperCase()} Files
              </div>
              <ul className="space-y-1 text-[11px] text-zinc-300 list-disc list-inside">
                {formatPrompts[activePromptTab].parserRules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Editable Prompt Box */}
          <Textarea
            label={`${formatPrompts[activePromptTab]?.label || `.${activePromptTab.toUpperCase()}`} AI Authoring Prompt`}
            rows={12}
            value={promptDraftText}
            onChange={(e) => setPromptDraftText(e.target.value)}
            className="font-mono text-xs leading-relaxed"
          />
        </div>
      </Modal>
    </div>
  );
};

export default LibraryPage;
