import React, { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getDocumentById,
  updateReadingProgress,
  getDocumentFormatPresets,
  reformatDocument,
  generateDocumentStudyPack,
  toggleYouTubeChapter,
  regenerateYouTubeNotes
} from "../services/documentService";
import { SERVER_BASE_URL } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  getBookmarks,
  createBookmark,
  deleteBookmark,
  getHighlights,
  createHighlight,
  updateHighlight,
  deleteHighlight,
  getNotes,
  createNote,
  deleteNote
} from "../services/annotationService";
import { createInterviewFromDocument } from "../services/interviewService";
import { StudyReader } from "../components/reader/StudyReader";
import { YouTubeStudyPlayer, formatSeconds } from "../components/reader/YouTubeStudyPlayer";
import {
  BookOpen,
  Layers,
  Bookmark,
  Highlighter,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Plus,
  Trash2,
  Sparkles,
  Edit3,
  X,
  Mic,
  FileText,
  Youtube,
  ExternalLink,
  Columns,
  Eye,
  EyeOff,
  Search,
  Wand2,
  ChevronUp,
  ChevronDown,
  X as XIcon,
  CheckCircle2,
  Circle,
  Clock
} from "lucide-react";
import {
  Button,
  Badge,
  Card,
  Kbd,
  SegmentedTabs,
  Modal,
  Drawer,
  ProgressBar,
  Select,
  Textarea
} from "../components/ui";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";

const extractYouTubeId = (doc) => {
  if (!doc) return "";
  if (doc.youtubeVideoId) return doc.youtubeVideoId;
  const raw = doc.youtubeUrl || doc.fileUrl || "";
  const match = raw.match(/(?:youtube\.com\/(?:embed\/|watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : "";
};

const parseTimestampToSeconds = (ts) => {
  if (!ts || typeof ts !== "string") return 0;
  const parts = ts.split(":").map((n) => parseInt(n, 10)).filter((n) => !isNaN(n));
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
};

export const ReaderPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("study"); // "study" or "original"

  // Active Tab for Sidebar: "toc", "highlights", "bookmarks", "notes"
  const [activeTab, setActiveTab] = useState("toc");
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );

  // Reader State
  const [currentPage, setCurrentPage] = useState(1);
  const [inputPageVal, setInputPageVal] = useState(1);
  const { user } = useAuth();
  const [readerTheme, setReaderTheme] = useState(() => user?.preferences?.theme || "dark");
  const [editingHighlightNote, setEditingHighlightNote] = useState("");
  const [fontSize, setFontSize] = useState(16);

  useEffect(() => {
    if (user?.preferences?.theme) {
      setReaderTheme(user.preferences.theme);
    }
  }, [user?.preferences?.theme]);

  // Annotation Data
  const [bookmarks, setBookmarks] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [notes, setNotes] = useState([]);

  // Annotation Input State
  const [newNoteContent, setNewNoteContent] = useState("");
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [selectedHighlightColor, setSelectedHighlightColor] = useState("yellow");
  const [selectedText, setSelectedText] = useState("");
  const [highlightNoteText, setHighlightNoteText] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [popoverPos, setPopoverPos] = useState(null);

  // Edit Existing Highlight Modal State
  const [editingHighlight, setEditingHighlight] = useState(null);
  const [startingInterview, setStartingInterview] = useState(false);

  // YouTube Player State
  const [videoStartSeconds, setVideoStartSeconds] = useState(0);
  const [liveVideoSeconds, setLiveVideoSeconds] = useState(0);
  const [capturedTimestamp, setCapturedTimestamp] = useState(null);
  const [videoAutoPlay, setVideoAutoPlay] = useState(false);
  const [showVideoPlayer, setShowVideoPlayer] = useState(true);
  const [videoLayout, setVideoLayout] = useState("stacked"); // "stacked" | "split"

  // YouTube Regenerate / Custom Notes Modal State
  const [ytModalOpen, setYtModalOpen] = useState(false);
  const [ytRegenMode, setYtRegenMode] = useState("ai"); // "ai" | "custom_md"
  const [ytRegenLang, setYtRegenLang] = useState("english");
  const [ytRegenText, setYtRegenText] = useState("");
  const [ytRegenerating, setYtRegenerating] = useState(false);

  // In-Document Search State
  const [docSearchOpen, setDocSearchOpen] = useState(false);
  const [docSearchQuery, setDocSearchQuery] = useState("");
  const [docMatchIdx, setDocMatchIdx] = useState(0);
  const [docMatchCount, setDocMatchCount] = useState(0);

  // Re-Format & Flashcards Modal State
  const [reformatOpen, setReformatOpen] = useState(false);
  const [formatPresets, setFormatPresets] = useState([]);
  const [reformatPreset, setReformatPreset] = useState("preserve_editorial");
  const [reformatPrompt, setReformatPrompt] = useState("");
  const [reformatting, setReformatting] = useState(false);
  const [generatingCards, setGeneratingCards] = useState(false);

  const mainCanvasRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const saveTimeoutRef = useRef(null);

  useEffect(() => {
    loadDocumentDetails();
    getDocumentFormatPresets()
      .then((res) => {
        if (res?.success) setFormatPresets(res.presets || []);
      })
      .catch(() => {});
  }, [id]);

  // Active-tab reading time heartbeat (every 60s while visible)
  useEffect(() => {
    if (!id) return;
    const interval = setInterval(() => {
      if (typeof window !== "undefined" && window.document.visibilityState === "visible") {
        updateReadingProgress(id, {
          currentPage,
          timeSpentIncrementSeconds: 60
        }).catch(() => {});
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [id, currentPage]);

  useEffect(() => {
    setInputPageVal(currentPage);
  }, [currentPage]);

  const loadDocumentDetails = async () => {
    try {
      setLoading(true);
      const res = await getDocumentById(id);
      if (res.success) {
        setDocument(res.data);
        setReformatPreset(res.data.formatPreset || "preserve_editorial");
        setReformatPrompt(res.data.customFormatPrompt || "");
        if (res.data.progress) {
          const initialPage = res.data.progress.currentPage || 1;
          setCurrentPage(initialPage);
          setInputPageVal(initialPage);
          if (res.data.progress.videoLastPositionSeconds > 0) {
            setVideoStartSeconds(res.data.progress.videoLastPositionSeconds);
            setLiveVideoSeconds(res.data.progress.videoLastPositionSeconds);
          }
        }
      }

      const [bRes, hRes, nRes] = await Promise.all([
        getBookmarks(id),
        getHighlights(id),
        getNotes(id)
      ]);

      if (bRes.success) setBookmarks(bRes.data);
      if (hRes.success) setHighlights(hRes.data);
      if (nRes.success) setNotes(nRes.data);
    } catch (err) {
      console.error("Failed to load document:", err);
    } finally {
      setLoading(false);
    }
  };

  // Dynamically compute rich Table of Contents from doc.toc, doc.aiChapters, or extracted headings
  const tableOfContents = useMemo(() => {
    if (!document) return [];

    if (Array.isArray(document.toc) && document.toc.length > 0) {
      return document.toc;
    }

    if (Array.isArray(document.aiChapters) && document.aiChapters.length > 0) {
      return document.aiChapters.map((chap, idx) => ({
        id: `chapter-${idx}`,
        chapterIndex: idx,
        level: 1,
        title: chap.title || `Chapter ${idx + 1}`,
        timestamp: chap.timestamp || "00:00",
        seconds: typeof chap.seconds === "number" ? chap.seconds : parseTimestampToSeconds(chap.timestamp),
        completed: Boolean(chap.completed),
        pageNumber: Math.max(1, Math.round((idx + 1) * ((document.totalPages || 1) / Math.max(1, document.aiChapters.length))))
      }));
    }

    const rawContent = document.extractedText || document.content || "";
    if (!rawContent) return [];

    const extracted = [];
    const headingRegex = /<h([1-3])[^>]*>(.*?)<\/h\1>/gi;
    let match;
    let index = 0;
    while ((match = headingRegex.exec(rawContent)) !== null && index < 60) {
      const level = parseInt(match[1], 10);
      const cleanTitle = match[2].replace(/<[^>]+>/g, "").trim();
      if (cleanTitle && cleanTitle.length >= 2 && cleanTitle.length < 120) {
        extracted.push({
          id: `heading-${index++}`,
          level,
          title: cleanTitle,
          pageNumber: document.totalPages > 1
            ? Math.min(document.totalPages, Math.max(1, Math.round((match.index / rawContent.length) * document.totalPages) + 1))
            : 1
        });
      }
    }
    return extracted;
  }, [document]);

  const closeSidebarOnMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const seekVideoTo = (seconds = 0) => {
    const cleanSec = Math.max(0, Math.floor(Number(seconds) || 0));
    setShowVideoPlayer(true);
    setVideoStartSeconds(cleanSec);
    setVideoAutoPlay(true);
    setLiveVideoSeconds(cleanSec);
    if (ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === "function") {
      ytPlayerRef.current.seekTo(cleanSec, true);
    }
    if (mainCanvasRef.current && videoLayout === "stacked") {
      mainCanvasRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleToggleChapter = async (chapterIndex, e) => {
    e?.stopPropagation();
    try {
      const res = await toggleYouTubeChapter(id, chapterIndex);
      if (res?.success && res.data) {
        setDocument((prev) =>
          prev
            ? {
                ...prev,
                aiChapters: res.data.aiChapters,
                progress: res.data.progress || prev.progress
              }
            : prev
        );
      }
    } catch {
      toast.error("Could not update chapter status.");
    }
  };

  const handleRegenerateYouTube = async () => {
    if (ytRegenMode === "custom_md" && !ytRegenText.trim()) {
      toast.warning("Please paste Markdown/text notes first.");
      return;
    }
    try {
      setYtRegenerating(true);
      const res = await regenerateYouTubeNotes(id, {
        mode: ytRegenMode,
        languageMode: ytRegenLang,
        customText: ytRegenText
      });
      if (res?.success && res.data) {
        setDocument(res.data);
        setYtModalOpen(false);
        toast.success(res.message || "Updated video notes!");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not update video notes.");
    } finally {
      setYtRegenerating(false);
    }
  };

  const handleTocClick = (item) => {
    closeSidebarOnMobile();
    if (isYouTubeDoc && item.id?.startsWith("chapter-")) {
      seekVideoTo(item.seconds ?? parseTimestampToSeconds(item.timestamp));
      return;
    }
    if (item.id?.startsWith("heading-")) {
      const headings = mainCanvasRef.current?.querySelectorAll("h1, h2, h3");
      if (headings) {
        for (const h of headings) {
          const text = h.textContent.trim().toLowerCase();
          const target = item.title.trim().toLowerCase();
          if (text === target || text.includes(target) || target.includes(text)) {
            h.scrollIntoView({ behavior: "smooth", block: "start" });
            h.classList.add("ring-2", "ring-indigo-500", "rounded", "transition-all");
            setTimeout(() => h.classList.remove("ring-2", "ring-indigo-500", "rounded"), 2200);
            return;
          }
        }
      }
    }
    handlePageOrScrollChange(item.pageNumber);
  };

  const handleStartDocInterview = async () => {
    if (!document) return;
    try {
      setStartingInterview(true);
      const res = await createInterviewFromDocument({
        documentId: id,
        title: `Interview: ${document.title}`,
        topic: document.subjectId?.name || document.subjectTitle || "General"
      });
      if (res?.success && res.interviewSet?._id) {
        navigate(`/interview/${res.interviewSet._id}`);
      }
    } catch (err) {
      console.error("Failed to start mock interview from document:", err);
      toast.error("Could not extract interview questions from this document. Try creating a set in Interview Hub.");
    } finally {
      setStartingInterview(false);
    }
  };

  const handleReformatDocument = async () => {
    try {
      setReformatting(true);
      const res = await reformatDocument(id, {
        formatPreset: reformatPreset,
        customFormatPrompt: reformatPrompt
      });
      if (res?.success && res.data) {
        setDocument(res.data);
        setReformatOpen(false);
        toast.success("Document reformatted cleanly!");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not reformat document.");
    } finally {
      setReformatting(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    try {
      setGeneratingCards(true);
      const res = await generateDocumentStudyPack(id);
      if (res?.success) {
        toast.success(res.message || "Flashcards ready in Revision Center!");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not generate flashcards.");
    } finally {
      setGeneratingCards(false);
    }
  };

  const jumpToSearchMatch = (direction = 1) => {
    const q = docSearchQuery.trim().toLowerCase();
    if (!q || !mainCanvasRef.current) {
      setDocMatchCount(0);
      return;
    }
    const blocks = Array.from(
      mainCanvasRef.current.querySelectorAll("h1, h2, h3, h4, p, li, td, blockquote, pre")
    ).filter((el) => el.textContent?.toLowerCase().includes(q));

    setDocMatchCount(blocks.length);
    if (blocks.length === 0) return;

    const nextIdx = (docMatchIdx + direction + blocks.length) % blocks.length;
    setDocMatchIdx(nextIdx);
    const targetEl = blocks[nextIdx];
    targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    targetEl.classList.add("ring-2", "ring-indigo-400", "rounded");
    setTimeout(() => targetEl.classList.remove("ring-2", "ring-indigo-400", "rounded"), 1600);
  };

  const handlePageOrScrollChange = (newPage) => {
    if (!document) return;
    const totalPages = Math.max(1, document.totalPages || 1);
    const targetPage = Math.min(Math.max(1, newPage), totalPages);

    setCurrentPage(targetPage);
    setInputPageVal(targetPage);

    if (mainCanvasRef.current && mode === "study") {
      const scrollParent = mainCanvasRef.current;
      const scrollableHeight = scrollParent.scrollHeight - scrollParent.clientHeight;
      if (scrollableHeight > 0) {
        const targetRatio = (targetPage - 1) / Math.max(1, totalPages - 1);
        const targetY = targetRatio * scrollableHeight;

        scrollParent.scrollTo({
          top: targetY,
          behavior: "smooth"
        });
      }
    }

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await updateReadingProgress(id, {
          currentPage: targetPage,
          timeSpentIncrementSeconds: 10
        });
      } catch (err) {
        console.error("Failed to auto-save progress:", err);
      }
    }, 2000);
  };

  const handlePageInputSubmit = (e) => {
    e.preventDefault();
    const parsed = parseInt(inputPageVal, 10);
    if (!isNaN(parsed) && document) {
      handlePageOrScrollChange(parsed);
    } else {
      setInputPageVal(currentPage);
    }
  };

  const handleCanvasScroll = (e) => {
    if (!document || !document.totalPages || document.totalPages <= 1) return;
    const target = e.currentTarget;
    const scrollableHeight = target.scrollHeight - target.clientHeight;
    if (scrollableHeight <= 0) return;

    const ratio = target.scrollTop / scrollableHeight;
    const calcPage = Math.min(
      document.totalPages,
      Math.max(1, Math.round(ratio * (document.totalPages - 1)) + 1)
    );

    if (calcPage !== currentPage) {
      setCurrentPage(calcPage);
      setInputPageVal(calcPage);
    }
  };

  const handleAddBookmark = async () => {
    try {
      const res = await createBookmark({
        documentId: id,
        pageNumber: currentPage,
        title: `Bookmark Page ${currentPage}`
      });
      if (res.success) {
        setBookmarks([...bookmarks, res.data]);
      }
    } catch (err) {
      console.error("Failed to add bookmark:", err);
    }
  };

  const handleCaptureTimestampForNote = () => {
    const curSec = ytPlayerRef.current?.getCurrentTime?.() ?? liveVideoSeconds ?? 0;
    const cleanSec = Math.max(0, Math.floor(curSec));
    setCapturedTimestamp({ seconds: cleanSec, label: formatSeconds(cleanSec) });
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    try {
      const res = await createNote({
        documentId: id,
        pageNumber: currentPage,
        timestampSeconds: isYouTubeDoc && capturedTimestamp ? capturedTimestamp.seconds : null,
        timestampLabel: isYouTubeDoc && capturedTimestamp ? capturedTimestamp.label : "",
        title:
          newNoteTitle ||
          (isYouTubeDoc && capturedTimestamp ? `Note @ ${capturedTimestamp.label}` : `Note Page ${currentPage}`),
        content: newNoteContent
      });
      if (res.success) {
        setNotes([res.data, ...notes]);
        setNewNoteContent("");
        setNewNoteTitle("");
        setCapturedTimestamp(null);
      }
    } catch (err) {
      console.error("Failed to create note:", err);
    }
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const text = selection.toString().trim();
    if (text.length >= 2) {
      setSelectedText(text);

      try {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const canvas = mainCanvasRef.current;

        if (canvas && rect.width > 0 && rect.height > 0) {
          const canvasRect = canvas.getBoundingClientRect();

          let popTop = rect.top - canvasRect.top + canvas.scrollTop - 90;
          if (popTop < canvas.scrollTop + 10) {
            popTop = rect.bottom - canvasRect.top + canvas.scrollTop + 10;
          }

          const selectionCenterX = rect.left + rect.width / 2;
          let popLeft = selectionCenterX - canvasRect.left;

          setPopoverPos({
            top: popTop,
            left: Math.max(96, Math.min(popLeft, canvasRect.width - 96))
          });
        } else {
          setPopoverPos(null);
        }
      } catch (e) {
        setPopoverPos(null);
      }
    }
  };

  const handleCanvasClick = (e) => {
    const tsBtn = e.target.closest("[data-yt-seconds]");
    if (tsBtn && isYouTubeDoc) {
      const sec = parseInt(tsBtn.getAttribute("data-yt-seconds") || "0", 10);
      if (!Number.isNaN(sec)) {
        seekVideoTo(sec);
      }
      return;
    }

    const markTag = e.target.closest("mark[data-highlight-id]");
    if (markTag) {
      const hId = markTag.getAttribute("data-highlight-id");
      const found = highlights.find((h) => h._id === hId);
      if (found) {
        setEditingHighlight(found);
      }
    }
  };

  const handleAddHighlight = async (colorOverride) => {
    if (!selectedText) return;
    const finalColor = colorOverride || selectedHighlightColor;
    try {
      const res = await createHighlight({
        documentId: id,
        pageNumber: currentPage,
        selectedText,
        color: finalColor,
        noteText: highlightNoteText
      });
      if (res.success) {
        setHighlights([res.data, ...highlights]);

        if (highlightNoteText.trim()) {
          const nRes = await createNote({
            documentId: id,
            pageNumber: currentPage,
            title: `Comment: "${selectedText.slice(0, 20)}..."`,
            content: highlightNoteText
          });
          if (nRes.success) {
            setNotes((prev) => [nRes.data, ...prev]);
          }
        }

        setSelectedText("");
        setHighlightNoteText("");
        setShowNoteInput(false);
        setPopoverPos(null);
      }
    } catch (err) {
      console.error("Failed to add highlight:", err);
    }
  };

  const handleUpdateHighlightColor = async (newColor, noteOverride) => {
    if (!editingHighlight) return;
    try {
      const nextNote = noteOverride !== undefined ? noteOverride : (editingHighlightNote ?? editingHighlight.noteText ?? "");
      const res = await updateHighlight(editingHighlight._id, {
        color: newColor || editingHighlight.color || "yellow",
        noteText: nextNote
      });
      if (res.success) {
        setHighlights((prev) =>
          prev.map((h) => (h._id === editingHighlight._id ? res.data : h))
        );
        setEditingHighlight(res.data);
      }
    } catch (err) {
      console.error("Failed to update highlight color:", err);
    }
  };

  const jumpToHighlight = (highlightId) => {
    if (!mainCanvasRef.current) return;
    const markEl = mainCanvasRef.current.querySelector(`[data-highlight-id="${highlightId}"]`);
    if (markEl) {
      markEl.scrollIntoView({ behavior: "smooth", block: "center" });
      markEl.classList.add("ring-2", "ring-indigo-500");
      setTimeout(() => markEl.classList.remove("ring-2", "ring-indigo-500"), 2000);
    }
  };

  if (loading) {
    return (
      <DocumentScannerLoader message="Loading StudyFlow Workspace Reader..." fullScreen={true} />
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen text-zinc-400 flex flex-col items-center justify-center p-4">
        <p>Document not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate("/library")} className="mt-4">
          ← Back to Library
        </Button>
      </div>
    );
  }

  const ytVideoId = extractYouTubeId(document);
  const isYouTubeDoc = document.fileType === "youtube" || Boolean(ytVideoId);
  const ytEmbedUrl = ytVideoId
    ? `https://www.youtube.com/embed/${ytVideoId}?rel=0&start=${videoStartSeconds}${videoAutoPlay ? "&autoplay=1" : ""}`
    : document.fileUrl || "";
  const ytWatchUrl =
    document.youtubeUrl ||
    (ytVideoId ? `https://www.youtube.com/watch?v=${ytVideoId}` : "");

  const sidebarTabs = [
    { id: "toc", label: "TOC", icon: Layers },
    { id: "highlights", label: `Marks (${highlights.length})`, icon: Highlighter },
    { id: "bookmarks", label: `Pins (${bookmarks.length})`, icon: Bookmark },
    { id: "notes", label: `Notes (${notes.length})`, icon: MessageSquare }
  ];

  return (
    <div className="h-[100dvh] text-zinc-100 flex flex-col overflow-hidden font-sans antialiased">
      {/* Precision Floating Reader Header */}
      <header className="bg-[#0E1015] border-b border-white/[0.08] px-3 sm:px-4 py-2 flex items-center justify-between z-20 shrink-0 gap-2 sm:gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        {/* Left: Back & Document Metadata */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate("/library")}
            title="Back to Library"
            className="h-8 w-8 p-0 shrink-0"
          />

          <Button
            variant={sidebarOpen ? "secondary" : "ghost"}
            size="sm"
            icon={Layers}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Toggle Sidebar"
            className="h-8 w-8 p-0 shrink-0"
          />

          <div className="flex flex-col min-w-0 flex-1">
            <h2 className="text-xs sm:text-sm font-semibold text-zinc-100 truncate max-w-full sm:max-w-md">
              {document.title}
            </h2>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] font-mono text-zinc-500 truncate">
              <span className="truncate">{document.subjectId?.name || document.subjectTitle || "General"}</span>
              <span>•</span>
              <span className="shrink-0">
                {isYouTubeDoc
                  ? `${document.aiChapters?.length || 0} Chapters`
                  : `Page ${currentPage} of ${document.totalPages || 1}`}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher */}
        <div className="hidden sm:flex items-center bg-[#08090C] border border-white/[0.08] rounded-md p-0.5 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode("study")}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              mode === "study"
                ? "bg-[#1C202C] text-white shadow-sm border border-white/[0.12]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {isYouTubeDoc ? "Video + Notes" : "Study Reflow"}
          </button>
          <button
            type="button"
            onClick={() => setMode("original")}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              mode === "original"
                ? "bg-[#1C202C] text-white shadow-sm border border-white/[0.12]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {isYouTubeDoc ? "Full Video" : document.fileType === "pdf" ? "Original PDF" : "Original File"}
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {mode === "study" && (
            <button
              type="button"
              onClick={() =>
                setReaderTheme((prev) => (prev === "dark" ? "sepia" : prev === "sepia" ? "light" : "dark"))
              }
              title="Switch Reader Theme (Dark / Sepia / Light)"
              className="hidden sm:inline-flex items-center h-7 px-2 rounded-md bg-[#08090C] border border-white/[0.08] text-[11px] font-mono text-zinc-300 hover:text-white cursor-pointer"
            >
              Theme: {readerTheme}
            </button>
          )}
          {mode === "study" && (
            <div className="hidden sm:flex items-center gap-1 bg-[#08090C] border border-white/[0.08] rounded-md px-2 py-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setFontSize(Math.max(12, fontSize - 2))}
                className="text-zinc-400 hover:text-white px-1 font-bold"
              >
                A-
              </button>
              <span className="text-[11px] text-zinc-500 px-1">{fontSize}px</span>
              <button
                type="button"
                onClick={() => setFontSize(Math.min(28, fontSize + 2))}
                className="text-zinc-400 hover:text-white px-1 font-bold"
              >
                A+
              </button>
            </div>
          )}

          {mode === "study" && !isYouTubeDoc && (
            <Button
              variant={docSearchOpen ? "indigo" : "ghost"}
              size="sm"
              icon={Search}
              onClick={() => setDocSearchOpen((prev) => !prev)}
              title="Find inside document"
              className="h-8 w-8 p-0 shrink-0"
            />
          )}

          {isYouTubeDoc ? (
            <Button
              variant="ghost"
              size="sm"
              icon={Wand2}
              onClick={() => setYtModalOpen(true)}
              title="Regenerate Video Notes or Attach Custom Markdown"
            >
              <span className="hidden xl:inline">Update Notes</span>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              icon={Wand2}
              onClick={() => setReformatOpen(true)}
              title="Re-Format Content Rules"
            >
              <span className="hidden xl:inline">Re-Format</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            icon={Sparkles}
            loading={generatingCards}
            onClick={handleGenerateFlashcards}
            title="Generate Flashcards for Revision Center"
          >
            <span className="hidden xl:inline">Flashcards</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            icon={Bookmark}
            onClick={handleAddBookmark}
            title="Bookmark Current Page"
          >
            <span className="hidden lg:inline">Bookmark</span>
          </Button>

          <Button
            variant="indigo"
            size="sm"
            icon={Mic}
            loading={startingInterview}
            onClick={handleStartDocInterview}
            title="Generate Interview Drill"
          >
            <span className="hidden sm:inline">Mock Drill</span>
          </Button>

          {/* Page Jump */}
          <form onSubmit={handlePageInputSubmit} className="hidden sm:flex items-center gap-0.5 bg-[#08090C] border border-white/[0.08] rounded-md p-0.5 font-mono text-xs">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePageOrScrollChange(currentPage - 1)}
              className="p-1 rounded text-zinc-400 hover:text-white disabled:opacity-30"
            >
              <ChevronLeft size={13} />
            </button>
            <input
              type="number"
              min={1}
              max={document.totalPages || 1}
              value={inputPageVal}
              onChange={(e) => setInputPageVal(e.target.value)}
              onBlur={handlePageInputSubmit}
              className="w-8 bg-transparent text-center font-bold text-zinc-200 focus:outline-none"
            />
            <span className="text-zinc-500 pr-1">/{document.totalPages || 1}</span>
            <button
              type="button"
              disabled={currentPage >= (document.totalPages || 1)}
              onClick={() => handlePageOrScrollChange(currentPage + 1)}
              className="p-1 rounded text-zinc-400 hover:text-white disabled:opacity-30"
            >
              <ChevronRight size={13} />
            </button>
          </form>
        </div>
      </header>

      {/* In-Document Search Bar */}
      {docSearchOpen && mode === "study" && !isYouTubeDoc && (
        <div className="bg-[#0B0D12] border-b border-white/[0.08] px-3 sm:px-4 py-2 flex items-center gap-2 z-20 shrink-0">
          <Search size={13} className="text-zinc-400 shrink-0" />
          <input
            type="text"
            value={docSearchQuery}
            onChange={(e) => {
              setDocSearchQuery(e.target.value);
              setDocMatchIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                jumpToSearchMatch(e.shiftKey ? -1 : 1);
              }
            }}
            placeholder="Find keyword or heading inside document..."
            className="flex-1 bg-transparent text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
            autoFocus
          />
          {docSearchQuery && (
            <span className="text-[11px] font-mono text-zinc-400 shrink-0">
              {docMatchCount > 0 ? `${docMatchIdx + 1}/${docMatchCount}` : "Find"}
            </span>
          )}
          <Button variant="ghost" size="sm" icon={ChevronUp} onClick={() => jumpToSearchMatch(-1)} className="h-7 w-7 p-0" />
          <Button variant="ghost" size="sm" icon={ChevronDown} onClick={() => jumpToSearchMatch(1)} className="h-7 w-7 p-0" />
          <Button variant="ghost" size="sm" icon={XIcon} onClick={() => setDocSearchOpen(false)} className="h-7 w-7 p-0" />
        </div>
      )}

      {/* Mobile Secondary Reader Controls Bar */}
      <div className="sm:hidden bg-[#0A0C10] border-b border-white/[0.06] px-3 py-1.5 flex items-center justify-between gap-2 z-20 shrink-0">
        <div className="flex items-center bg-[#08090C] border border-white/[0.08] rounded-md p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => setMode("study")}
            className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
              mode === "study"
                ? "bg-[#1C202C] text-white border border-white/[0.12]"
                : "text-zinc-400"
            }`}
          >
            {isYouTubeDoc ? "Video + Notes" : "Reflow"}
          </button>
          <button
            type="button"
            onClick={() => setMode("original")}
            className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
              mode === "original"
                ? "bg-[#1C202C] text-white border border-white/[0.12]"
                : "text-zinc-400"
            }`}
          >
            {isYouTubeDoc ? "Video" : "PDF"}
          </button>
        </div>

        {mode === "study" && (
          <div className="flex items-center gap-1 bg-[#08090C] border border-white/[0.08] rounded-md px-1.5 py-0.5 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setFontSize(Math.max(12, fontSize - 2))}
              className="text-zinc-300 px-1 font-bold"
            >
              A-
            </button>
            <span className="text-zinc-500">{fontSize}</span>
            <button
              type="button"
              onClick={() => setFontSize(Math.min(28, fontSize + 2))}
              className="text-zinc-300 px-1 font-bold"
            >
              A+
            </button>
          </div>
        )}

        <form onSubmit={handlePageInputSubmit} className="flex items-center gap-0.5 bg-[#08090C] border border-white/[0.08] rounded-md p-0.5 font-mono text-[11px]">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => handlePageOrScrollChange(currentPage - 1)}
            className="p-1 text-zinc-400 disabled:opacity-30"
          >
            <ChevronLeft size={12} />
          </button>
          <input
            type="number"
            min={1}
            max={document.totalPages || 1}
            value={inputPageVal}
            onChange={(e) => setInputPageVal(e.target.value)}
            onBlur={handlePageInputSubmit}
            className="w-7 bg-transparent text-center font-bold text-zinc-200 focus:outline-none text-xs"
          />
          <span className="text-zinc-500 pr-1">/{document.totalPages || 1}</span>
          <button
            type="button"
            disabled={currentPage >= (document.totalPages || 1)}
            onClick={() => handlePageOrScrollChange(currentPage + 1)}
            className="p-1 text-zinc-400 disabled:opacity-30"
          >
            <ChevronRight size={12} />
          </button>
        </form>
      </div>

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px] z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar Drawer */}
        <div
          className={`absolute md:relative inset-y-0 left-0 w-[85vw] max-w-[320px] md:w-80 bg-[#0E1015] border-r border-white/[0.08] flex flex-col z-30 transition-all duration-300 ${
            sidebarOpen ? "ml-0 shadow-2xl" : "-ml-[85vw] md:-ml-80"
          }`}
        >
          <div className="p-2 border-b border-white/[0.06] bg-[#08090C]">
            <SegmentedTabs
              tabs={sidebarTabs}
              activeTab={activeTab}
              onChange={setActiveTab}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {activeTab === "toc" && (
              <div className="space-y-1">
                {tableOfContents && tableOfContents.length > 0 ? (
                  tableOfContents.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className={`w-full px-2 py-1.5 rounded-md text-xs flex items-center gap-2 transition-colors ${
                        item.level === 1
                          ? "font-semibold text-zinc-100 bg-white/[0.02]"
                          : item.level === 2
                          ? "pl-4 text-zinc-300"
                          : "pl-6 text-zinc-400"
                      } hover:text-white hover:bg-white/[0.06]`}
                    >
                      {isYouTubeDoc && typeof item.chapterIndex === "number" && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleChapter(item.chapterIndex, e)}
                          className="shrink-0 text-zinc-500 hover:text-emerald-400 cursor-pointer"
                          title={item.completed ? "Mark chapter unwatched" : "Mark chapter watched"}
                        >
                          {item.completed ? (
                            <CheckCircle2 size={14} className="text-emerald-400" />
                          ) : (
                            <Circle size={14} />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTocClick(item)}
                        className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className={`truncate ${item.completed ? "line-through text-zinc-500" : ""}`}>
                          {item.title}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                          {item.timestamp ? item.timestamp : `P.${item.pageNumber}`}
                        </span>
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-xs text-zinc-500">
                    No Table of Contents detected. Use page jump above.
                  </div>
                )}
              </div>
            )}

            {activeTab === "highlights" && (
              <div className="space-y-2">
                {highlights.map((h) => (
                  <div
                    key={h._id}
                    onClick={() => {
                      jumpToHighlight(h._id);
                      setEditingHighlight(h);
                      setEditingHighlightNote(h.noteText || "");
                      closeSidebarOnMobile();
                    }}
                    className="p-3 rounded-md bg-[#0E1015] border border-white/[0.06] hover:border-white/[0.14] cursor-pointer space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-indigo-400 font-semibold">Page {h.pageNumber}</span>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await deleteHighlight(h._id);
                          setHighlights(highlights.filter((item) => item._id !== h._id));
                        }}
                        className="text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-200 line-clamp-2 italic">
                      "{h.selectedText}"
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "bookmarks" && (
              <div className="space-y-2">
                {bookmarks.map((b) => (
                  <div
                    key={b._id}
                    onClick={() => {
                      handlePageOrScrollChange(b.pageNumber);
                      closeSidebarOnMobile();
                    }}
                    className="p-2.5 rounded-md bg-[#0E1015] border border-white/[0.06] hover:border-white/[0.14] cursor-pointer flex items-center justify-between text-xs"
                  >
                    <span className="text-zinc-200 font-medium">{b.title || `Page ${b.pageNumber}`}</span>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await deleteBookmark(b._id);
                        setBookmarks(bookmarks.filter((item) => item._id !== b._id));
                      }}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "notes" && (
              <div className="space-y-3">
                <form onSubmit={handleAddNote} className="space-y-2 pb-3 border-b border-white/[0.06]">
                  {isYouTubeDoc && (
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Clock}
                        onClick={handleCaptureTimestampForNote}
                        className="text-[11px] h-7"
                      >
                        Pin @ {formatSeconds(liveVideoSeconds)}
                      </Button>
                      {capturedTimestamp && (
                        <button
                          type="button"
                          onClick={() => setCapturedTimestamp(null)}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-rose-500/20 hover:text-rose-300"
                          title="Remove pinned timestamp"
                        >
                          Pinned {capturedTimestamp.label} ×
                        </button>
                      )}
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="Note title (optional)..."
                    value={newNoteTitle}
                    onChange={(e) => setNewNoteTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#08090C] border border-white/[0.08] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-white/[0.2]"
                  />
                  <textarea
                    rows={2}
                    placeholder={isYouTubeDoc ? "Write a timestamped video note..." : "Write a personal study note..."}
                    value={newNoteContent}
                    onChange={(e) => setNewNoteContent(e.target.value)}
                    className="w-full p-2.5 rounded-md bg-[#08090C] border border-white/[0.08] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-white/[0.2] font-mono"
                  />
                  <Button type="submit" variant="primary" size="sm" className="w-full">
                    Save Note
                  </Button>
                </form>

                <div className="space-y-2">
                  {notes.map((n) => (
                    <div key={n._id} className="p-3 rounded-md bg-[#0E1015] border border-white/[0.06] space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                        {typeof n.timestampSeconds === "number" && isYouTubeDoc ? (
                          <button
                            type="button"
                            onClick={() => seekVideoTo(n.timestampSeconds)}
                            className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 font-semibold cursor-pointer"
                            title="Jump video to this note's timestamp"
                          >
                            ▶ {n.timestampLabel || formatSeconds(n.timestampSeconds)}
                          </button>
                        ) : (
                          <span>Page {n.pageNumber}</span>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteNote(n._id);
                            setNotes(notes.filter((item) => item._id !== n._id));
                          }}
                          className="hover:text-rose-400"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <p className="text-xs text-zinc-200 leading-relaxed font-sans">{n.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Reading Canvas */}
        <div
          ref={mainCanvasRef}
          onScroll={handleCanvasScroll}
          onMouseUp={handleTextSelection}
          onTouchEnd={() => setTimeout(handleTextSelection, 250)}
          onClick={handleCanvasClick}
          className="flex-1 min-w-0 overflow-y-auto p-3.5 sm:p-8 lg:p-12 relative flex justify-center"
        >
          <div
            className={`w-full min-w-0 space-y-6 ${
              isYouTubeDoc && mode === "study" && videoLayout === "split"
                ? "max-w-6xl"
                : isYouTubeDoc && mode === "original"
                ? "max-w-5xl"
                : "max-w-3xl"
            }`}
            style={{ fontSize: `${fontSize}px` }}
          >
            {isYouTubeDoc ? (
              mode === "study" ? (
                <div
                  className={
                    videoLayout === "split" && showVideoPlayer
                      ? "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                      : "space-y-6"
                  }
                >
                  {/* Responsive YouTube Video Player Card */}
                  <div
                    className={
                      videoLayout === "split" && showVideoPlayer
                        ? "lg:col-span-5 lg:sticky lg:top-0 space-y-2 min-w-0"
                        : "space-y-2 min-w-0"
                    }
                  >
                    <div className="rounded-xl overflow-hidden border border-white/[0.1] bg-[#0E1015] shadow-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#08090C] border-b border-white/[0.06] text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Youtube size={15} className="text-rose-500 shrink-0" />
                          <span className="font-semibold text-zinc-200 truncate">
                            YouTube Video Player
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setVideoLayout((prev) => (prev === "stacked" ? "split" : "stacked"))
                            }
                            className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                            title="Toggle Split View / Stacked View"
                          >
                            <Columns size={12} />
                            <span>{videoLayout === "split" ? "Stack" : "Split"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowVideoPlayer((prev) => !prev)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            {showVideoPlayer ? <EyeOff size={12} /> : <Eye size={12} />}
                            <span>{showVideoPlayer ? "Hide" : "Show"}</span>
                          </button>

                          {ytWatchUrl && (
                            <a
                              href={ytWatchUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-indigo-300 hover:text-indigo-200 hover:bg-indigo-500/10 transition-colors"
                            >
                              <ExternalLink size={12} />
                              <span className="hidden xs:inline">YouTube</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {showVideoPlayer && (
                        <div className="relative aspect-video w-full bg-black">
                          <YouTubeStudyPlayer
                            ref={ytPlayerRef}
                            videoId={ytVideoId}
                            title={document.title}
                            initialSeconds={videoStartSeconds}
                            onTimeUpdate={setLiveVideoSeconds}
                            onProgressSave={(sec, dur) => {
                              updateReadingProgress(id, {
                                currentPage,
                                videoLastPositionSeconds: sec,
                                videoDurationSeconds: dur,
                                timeSpentIncrementSeconds: 10
                              }).catch(() => {});
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI Study Notes below or beside video */}
                  <div
                    className={
                      videoLayout === "split" && showVideoPlayer
                        ? "lg:col-span-7 min-w-0"
                        : "min-w-0"
                    }
                  >
                    <StudyReader
                      htmlContent={document.extractedText || document.content || ""}
                      highlights={highlights}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl overflow-hidden border border-white/[0.1] bg-black shadow-2xl">
                    <div className="relative aspect-video w-full bg-black">
                      <YouTubeStudyPlayer
                        ref={ytPlayerRef}
                        videoId={ytVideoId}
                        title={document.title}
                        initialSeconds={videoStartSeconds}
                        onTimeUpdate={setLiveVideoSeconds}
                        onProgressSave={(sec, dur) => {
                          updateReadingProgress(id, {
                            currentPage,
                            videoLastPositionSeconds: sec,
                            videoDurationSeconds: dur,
                            timeSpentIncrementSeconds: 10
                          }).catch(() => {});
                        }}
                      />
                    </div>
                  </div>

                  {Array.isArray(document.aiChapters) && document.aiChapters.length > 0 && (
                    <div className="rounded-xl border border-white/[0.08] bg-[#0E1015] p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                          Jump to Video Chapter
                        </span>
                        {ytWatchUrl && (
                          <a
                            href={ytWatchUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-mono text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                          >
                            <ExternalLink size={12} /> Watch on YouTube
                          </a>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {document.aiChapters.map((ch, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-indigo-500/40 flex items-center gap-2.5 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={(e) => handleToggleChapter(idx, e)}
                              className="shrink-0 text-zinc-500 hover:text-emerald-400 cursor-pointer"
                              title={ch.completed ? "Mark chapter unwatched" : "Mark chapter watched"}
                            >
                              {ch.completed ? (
                                <CheckCircle2 size={15} className="text-emerald-400" />
                              ) : (
                                <Circle size={15} />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                seekVideoTo(
                                  typeof ch.seconds === "number"
                                    ? ch.seconds
                                    : parseTimestampToSeconds(ch.timestamp)
                                )
                              }
                              className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer"
                            >
                              <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-mono text-[11px] font-bold shrink-0">
                                {ch.timestamp || "00:00"}
                              </span>
                              <span className={`text-xs font-medium line-clamp-2 ${ch.completed ? "line-through text-zinc-500" : "text-zinc-200"}`}>
                                {ch.title}
                              </span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : mode === "study" ? (
              <StudyReader
                htmlContent={document.extractedText || document.content || ""}
                highlights={highlights}
                theme={readerTheme}
              />
            ) : document.fileType !== "pdf" ? (
              <div className="p-8 rounded-xl bg-[#0E1015] border border-white/[0.08] text-center space-y-3 max-w-lg mx-auto my-8">
                <FileText size={28} className="text-indigo-400 mx-auto" />
                <h4 className="text-sm font-semibold text-white">
                  Original .{document.fileType || "file"} Source File
                </h4>
                <p className="text-xs text-zinc-400">
                  Non-PDF files render cleanly in &quot;Study Reflow&quot; mode, or you can download the original file below.
                </p>
                <a
                  href={
                    document.fileUrl?.startsWith("http")
                      ? document.fileUrl
                      : `${SERVER_BASE_URL}${document.fileUrl?.startsWith("/") ? "" : "/"}${document.fileUrl || document.filePath || ""}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Download Original .{document.fileType || "file"}
                </a>
              </div>
            ) : (
              <div className="w-full space-y-2">
                <div className="flex sm:hidden items-center justify-between gap-2 p-2.5 rounded-lg bg-[#0E1015] border border-white/[0.08] text-xs">
                  <span className="text-zinc-400 truncate">Mobile PDF fallback:</span>
                  <a
                    href={
                      document.fileUrl?.startsWith("http")
                        ? document.fileUrl
                        : `${SERVER_BASE_URL}${document.fileUrl?.startsWith("/") ? "" : "/"}${document.fileUrl || document.filePath || ""}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold shrink-0"
                  >
                    Open Full PDF
                  </a>
                </div>
                <div className="w-full min-h-[420px] sm:min-h-[700px] rounded-lg overflow-hidden border border-white/[0.08] bg-[#0E1015]">
                  <iframe
                    src={
                      document.fileUrl?.startsWith("http")
                        ? document.fileUrl
                        : `${SERVER_BASE_URL}${document.fileUrl?.startsWith("/") ? "" : "/"}${document.fileUrl || document.filePath || ""}`
                    }
                    className="w-full h-[70dvh] sm:h-[85vh] border-none"
                    title="PDF Viewer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Floating Selection Popover */}
          {popoverPos && selectedText && (
            <div
              style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
              className="absolute z-50 -translate-x-1/2 p-2 rounded-lg bg-[#141720] border border-white/[0.12] shadow-2xl space-y-2 animate-in fade-in zoom-in-95 min-w-[180px]"
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5">
                  {["yellow", "green", "blue", "pink"].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        setSelectedHighlightColor(color);
                        handleAddHighlight(color);
                      }}
                      className={`w-5 h-5 rounded-full transition-transform hover:scale-125 cursor-pointer ${
                        color === "yellow" ? "bg-amber-400" : color === "green" ? "bg-emerald-400" : color === "blue" ? "bg-sky-400" : "bg-pink-400"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowNoteInput((prev) => !prev)}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-zinc-200 hover:bg-indigo-500/30 cursor-pointer"
                >
                  {showNoteInput ? "Hide Note" : "+ Note"}
                </button>
              </div>
              {showNoteInput && (
                <input
                  type="text"
                  value={highlightNoteText}
                  onChange={(e) => setHighlightNoteText(e.target.value)}
                  placeholder="Optional note on highlight..."
                  className="w-full px-2 py-1 rounded bg-[#08090C] border border-white/[0.1] text-[11px] text-white focus:outline-none"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Re-Format Document Modal */}
      <Modal
        isOpen={reformatOpen}
        onClose={() => setReformatOpen(false)}
        title="Re-Format Study Document"
        icon={Wand2}
        description="Apply locked StudyFlow formatting rules without re-uploading the file"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setReformatOpen(false)}>
              Cancel
            </Button>
            <Button variant="indigo" size="sm" loading={reformatting} onClick={handleReformatDocument}>
              Apply Format
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            label="Re-Parse Mode"
            value={reformatPreset}
            onChange={(e) => setReformatPreset(e.target.value)}
            options={[
              { value: "preserve_editorial", label: "Re-parse Original File (Exact Content)" },
              { value: "clean_structured", label: "AI Clean & Repair Structure" },
              { value: "study_flashcards", label: "AI Clean Structure + Generate Flashcards" }
            ]}
          />
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Re-parses the stored document using StudyFlow&apos;s updated DOCX/PDF/MD parser without re-uploading.
          </p>
        </div>
      </Modal>

      {/* Regenerate / Attach Custom Notes Modal for YouTube Videos */}
      <Modal
        isOpen={ytModalOpen}
        onClose={() => setYtModalOpen(false)}
        title="Update Video Study Notes"
        icon={Wand2}
        description="Regenerate AI notes (English or Bilingual Marathi) OR attach your own formatted Markdown (.md) notes."
        maxWidth="max-w-xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setYtModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="indigo" size="sm" loading={ytRegenerating} onClick={handleRegenerateYouTube}>
              {ytRegenMode === "custom_md" ? "Attach Markdown Notes" : "Regenerate AI Notes"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 bg-[#08090C] p-1 rounded-lg border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setYtRegenMode("ai")}
              className={`py-2 px-3 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                ytRegenMode === "ai"
                  ? "bg-[#1C202C] text-white font-semibold border border-indigo-500/40"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              AI Regenerate
            </button>
            <button
              type="button"
              onClick={() => setYtRegenMode("custom_md")}
              className={`py-2 px-3 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                ytRegenMode === "custom_md"
                  ? "bg-[#1C202C] text-white font-semibold border border-indigo-500/40"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Attach Custom .MD
            </button>
          </div>

          {ytRegenMode === "ai" ? (
            <>
              <Select
                label="Output Language"
                value={ytRegenLang}
                onChange={(e) => setYtRegenLang(e.target.value)}
                options={[
                  { value: "english", label: "English (Technical & Concise)" },
                  { value: "bilingual_marathi", label: "Bilingual (English + Simple Marathi)" }
                ]}
              />
              <Textarea
                label="Optional Video Transcript Override"
                rows={6}
                placeholder="Leave blank to reuse/auto-fetch YouTube captions, or paste transcript text here..."
                value={ytRegenText}
                onChange={(e) => setYtRegenText(e.target.value)}
                className="font-mono text-xs"
              />
            </>
          ) : (
            <Textarea
              label="Paste Formatted Markdown (.md) Notes"
              rows={9}
              placeholder="# Topic Title&#10;## [04:15] Concept Walkthrough&#10;```javascript&#10;// code example&#10;```"
              value={ytRegenText}
              onChange={(e) => setYtRegenText(e.target.value)}
              className="font-mono text-xs"
            />
          )}
        </div>
      </Modal>

      {/* Edit Existing Highlight Modal */}
      <Modal
        isOpen={Boolean(editingHighlight)}
        onClose={() => setEditingHighlight(null)}
        title="Edit Highlight"
        icon={Highlighter}
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              icon={Trash2}
              onClick={async () => {
                if (!editingHighlight?._id) return;
                await deleteHighlight(editingHighlight._id);
                setHighlights((prev) => prev.filter((item) => item._id !== editingHighlight._id));
                setEditingHighlight(null);
              }}
            >
              Remove
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingHighlight(null)}>
                Close
              </Button>
              <Button
                variant="indigo"
                size="sm"
                onClick={() => handleUpdateHighlightColor(editingHighlight?.color || "yellow", editingHighlightNote)}
              >
                Save Note
              </Button>
            </div>
          </div>
        }
      >
        {editingHighlight && (
          <div className="space-y-3">
            <p className="p-3 rounded-md bg-[#08090C] border border-white/[0.08] text-xs italic text-zinc-300">
              &quot;{editingHighlight.selectedText}&quot;
            </p>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-zinc-400">Color:</span>
              {["yellow", "green", "blue", "pink"].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleUpdateHighlightColor(color, editingHighlightNote)}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    editingHighlight.color === color ? "ring-2 ring-white scale-110" : "opacity-80 hover:opacity-100"
                  } ${
                    color === "yellow" ? "bg-amber-400" : color === "green" ? "bg-emerald-400" : color === "blue" ? "bg-sky-400" : "bg-pink-400"
                  }`}
                />
              ))}
            </div>
            <input
              type="text"
              value={editingHighlightNote}
              onChange={(e) => setEditingHighlightNote(e.target.value)}
              placeholder="Add or edit highlight note..."
              className="w-full px-3 py-2 rounded-md bg-[#08090C] border border-white/[0.1] text-xs text-white focus:outline-none"
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ReaderPage;
