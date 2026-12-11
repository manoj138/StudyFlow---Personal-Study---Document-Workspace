import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import {
  Bookmark,
  MessageSquare,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  ChevronRight,
  Layers,
  Highlighter,
  Download,
  Sparkles,
  ChevronLeft
} from "lucide-react";
import { getDailySprint } from "../services/interviewService";
import { generateDocumentStudyPack } from "../services/documentService";
import { getHighlights, getNotes } from "../services/annotationService";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import { FlashcardItem } from "../components/flashcard/FlashcardItem";
import { useToast } from "../context/ToastContext";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  PageHeader,
  SegmentedTabs,
  EmptyState
} from "../components/ui";

export const RevisionPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [documents, setDocuments] = useState([]);
  const [sprintData, setSprintData] = useState(null);
  const [highlights, setHighlights] = useState([]);
  const [notes, setNotes] = useState([]);
  const [activeTab, setActiveTab] = useState("spaced"); // "spaced" | "flashcards" | "annotations"
  const [loading, setLoading] = useState(true);

  // Flashcards Deck Viewer State
  const [selectedDocId, setSelectedDocId] = useState("");
  const [cardIdx, setCardIdx] = useState(0);
  const [generatingForDoc, setGeneratingForDoc] = useState("");

  useEffect(() => {
    fetchRevisionFeed();
  }, []);

  const fetchRevisionFeed = async () => {
    try {
      setLoading(true);
      const [docsRes, sprintRes, hlRes, ntRes] = await Promise.allSettled([
        API.get("/documents", { params: { includeFlashcards: "1" } }),
        getDailySprint(),
        getHighlights(),
        getNotes()
      ]);

      if (docsRes.status === "fulfilled" && docsRes.value?.data?.success) {
        const list = docsRes.value.data.data || [];
        setDocuments(list);
        const firstWithCards = list.find((d) => d.aiFlashcards?.length > 0) || list[0];
        if (firstWithCards?._id) setSelectedDocId(firstWithCards._id);
      }
      if (sprintRes.status === "fulfilled" && sprintRes.value?.success) {
        setSprintData(sprintRes.value);
      }
      if (hlRes.status === "fulfilled" && hlRes.value?.success) {
        setHighlights(hlRes.value.data || []);
      }
      if (ntRes.status === "fulfilled" && ntRes.value?.success) {
        setNotes(ntRes.value.data || []);
      }
    } catch (err) {
      console.error("Failed to load revision items:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFlashcards = async (docId) => {
    try {
      setGeneratingForDoc(docId);
      const res = await generateDocumentStudyPack(docId);
      if (res?.success && res.data) {
        setDocuments((prev) =>
          prev.map((d) =>
            d._id === docId
              ? {
                  ...d,
                  aiSummary: res.data.aiSummary,
                  aiKeyPoints: res.data.aiKeyPoints,
                  aiFlashcards: res.data.aiFlashcards
                }
              : d
          )
        );
        setSelectedDocId(docId);
        setCardIdx(0);
        toast.success(res.message || "Flashcards generated!");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not generate flashcards.");
    } finally {
      setGeneratingForDoc("");
    }
  };

  const handleExportMarkdown = () => {
    const docMap = new Map(documents.map((d) => [String(d._id), d.title]));
    const lines = ["# StudyFlow — Saved Highlights & Notes", ""];

    if (highlights.length > 0) {
      lines.push("## Highlights", "");
      highlights.forEach((h) => {
        const docName = docMap.get(String(h.documentId)) || "Document";
        lines.push(`- **[${docName} • P.${h.pageNumber || 1}]** "${h.selectedText}"`);
        if (h.noteText) lines.push(`  - Note: ${h.noteText}`);
      });
      lines.push("");
    }

    if (notes.length > 0) {
      lines.push("## Personal Notes", "");
      notes.forEach((n) => {
        const docName = docMap.get(String(n.documentId)) || "Document";
        lines.push(`### ${n.title || "Note"} (${docName} • P.${n.pageNumber || 1})`);
        lines.push(n.content || "", "");
      });
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "StudyFlow_Revision_Notes.md";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported StudyFlow_Revision_Notes.md");
  };

  const dueQuestions = sprintData?.sprintQuestions || [];
  const totalFlashcardsCount = documents.reduce((acc, d) => acc + (d.aiFlashcards?.length || 0), 0);
  const selectedDoc = documents.find((d) => d._id === selectedDocId) || null;
  const activeDeck = selectedDoc?.aiFlashcards || [];

  const tabOptions = [
    {
      id: "spaced",
      label: "Active Recall Queue",
      count: sprintData?.stats?.dueCount ?? dueQuestions.length,
      icon: RotateCcw
    },
    {
      id: "flashcards",
      label: "Document Flashcards",
      count: totalFlashcardsCount,
      icon: Layers
    },
    {
      id: "annotations",
      label: "Highlights & Notes",
      count: highlights.length + notes.length,
      icon: Highlighter
    }
  ];

  const docTitleById = new Map(documents.map((d) => [String(d._id), d.title]));

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // RETENTION ENGINE"
        title="Revision Center"
        description="Spaced repetition interview recall, interactive document flashcards, and all your saved highlights & notes in one place."
        actions={
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <div className="bg-zinc-900 px-3 py-1.5 rounded-md border border-zinc-800 text-center min-w-[80px]">
              <span className="text-[10px] uppercase font-mono text-zinc-500 block">Due Today</span>
              <span className="text-base font-bold text-amber-400 font-mono leading-none">
                {sprintData?.stats?.dueCount ?? dueQuestions.length}
              </span>
            </div>
            <div className="bg-zinc-900 px-3 py-1.5 rounded-md border border-zinc-800 text-center min-w-[80px]">
              <span className="text-[10px] uppercase font-mono text-zinc-500 block">Mastered</span>
              <span className="text-base font-bold text-emerald-400 font-mono leading-none">
                {sprintData?.stats?.masteredCount || 0}
              </span>
            </div>
            {dueQuestions.length > 0 && (
              <Button
                variant="indigo"
                size="sm"
                onClick={() => navigate("/interview/sprint?filter=due")}
              >
                Start Due Sprint
              </Button>
            )}
          </div>
        }
      />

      <div>
        <SegmentedTabs tabs={tabOptions} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {loading ? (
        <DocumentScannerLoader message="Loading Revision Feed..." fullScreen={false} />
      ) : activeTab === "spaced" ? (
        dueQuestions.length === 0 ? (
          <Card className="p-10 text-center border-dashed border-zinc-800 max-w-md mx-auto my-8 space-y-3">
            <div className="w-10 h-10 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
              <CheckCircle2 size={20} />
            </div>
            <CardTitle className="text-sm font-semibold">All caught up for today</CardTitle>
            <CardDescription>
              No questions are currently due for spaced repetition review. Practice past sets or explore the Interview Hub.
            </CardDescription>
            <Button variant="indigo" size="sm" onClick={() => navigate("/interview")}>
              Open Interview Hub
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {dueQuestions.map((q, idx) => (
              <Card
                key={q.questionId || idx}
                interactive
                onClick={() => navigate("/interview/sprint?filter=due")}
                className="space-y-3 flex flex-col justify-between overflow-hidden"
              >
                <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <Badge variant="accent" size="sm">
                      {q.category || "MERN"}
                    </Badge>
                  </div>
                  <Badge variant="warning" size="sm" className="shrink-0">
                    Due for Review
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-2 py-0">
                  <h4 className="text-xs sm:text-sm font-medium text-zinc-100 line-clamp-2 leading-snug">
                    {q.question}
                  </h4>
                  {q.marathiExplanation && (
                    <span className="text-[10px] text-amber-400/80 font-mono block">
                      Concept Note Available
                    </span>
                  )}
                </CardContent>

                <CardFooter className="pt-2 text-xs text-zinc-400 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-zinc-500 truncate min-w-0 flex-1">
                    {q.setTitle}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-300 shrink-0">
                    Practice <ChevronRight size={13} />
                  </span>
                </CardFooter>
              </Card>
            ))}
          </div>
        )
      ) : activeTab === "flashcards" ? (
        documents.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No study documents yet"
            description="Upload PDFs, DOCX, Markdown, or YouTube videos in Library to build interactive flashcard decks."
            actionLabel="Go to Library"
            onAction={() => navigate("/library")}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Document Deck Picker */}
            <Card className="lg:col-span-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Document Decks ({documents.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[520px] overflow-y-auto">
                {documents.map((doc) => {
                  const count = doc.aiFlashcards?.length || 0;
                  const active = doc._id === selectedDocId;
                  return (
                    <div
                      key={doc._id}
                      onClick={() => {
                        setSelectedDocId(doc._id);
                        setCardIdx(0);
                      }}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors space-y-2 ${
                        active
                          ? "bg-[#171B26] border-indigo-500/50"
                          : "bg-[#08090C] border-white/[0.06] hover:border-white/[0.14]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-100 line-clamp-2">
                          {doc.title}
                        </span>
                        <Badge variant={count > 0 ? "success" : "neutral"} size="sm" className="shrink-0">
                          {count} cards
                        </Badge>
                      </div>
                      {count === 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Sparkles}
                          loading={generatingForDoc === doc._id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleGenerateFlashcards(doc._id);
                          }}
                          className="w-full"
                        >
                          Generate Flashcards
                        </Button>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Interactive 3D Flashcard Deck Player */}
            <div className="lg:col-span-8 space-y-4">
              {selectedDoc && activeDeck.length > 0 ? (
                <Card>
                  <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                    <div className="min-w-0">
                      <CardTitle className="text-sm truncate">{selectedDoc.title}</CardTitle>
                      <CardDescription>
                        Card {cardIdx + 1} of {activeDeck.length} • Click card to flip
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Sparkles}
                      loading={generatingForDoc === selectedDoc._id}
                      onClick={() => handleGenerateFlashcards(selectedDoc._id)}
                    >
                      Regenerate
                    </Button>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <FlashcardItem
                      key={`${selectedDoc._id}-${cardIdx}`}
                      card={activeDeck[cardIdx]}
                      index={cardIdx}
                      showRatings={false}
                    />

                    <div className="flex items-center justify-between pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={ChevronLeft}
                        disabled={cardIdx === 0}
                        onClick={() => setCardIdx((prev) => Math.max(0, prev - 1))}
                      >
                        Prev Card
                      </Button>
                      <span className="text-xs font-mono text-zinc-400">
                        {cardIdx + 1} / {activeDeck.length}
                      </span>
                      <Button
                        variant="indigo"
                        size="sm"
                        icon={ChevronRight}
                        disabled={cardIdx >= activeDeck.length - 1}
                        onClick={() => setCardIdx((prev) => Math.min(activeDeck.length - 1, prev + 1))}
                      >
                        Next Card
                      </Button>
                    </div>

                    {selectedDoc.aiSummary && (
                      <div className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 block">
                          Document Summary
                        </span>
                        <p className="text-xs text-zinc-300 leading-relaxed">{selectedDoc.aiSummary}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <EmptyState
                  icon={Layers}
                  title="No flashcards generated for this document yet"
                  description="Click Generate Flashcards on the selected document to create an active-recall deck."
                  actionLabel={selectedDoc ? "Generate Flashcards Now" : "Open Library"}
                  actionIcon={Sparkles}
                  actionVariant="indigo"
                  onAction={() =>
                    selectedDoc ? handleGenerateFlashcards(selectedDoc._id) : navigate("/library")
                  }
                />
              )}
            </div>
          </div>
        )
      ) : (
        /* TAB 3: Unified Cross-Document Highlights & Notes + Markdown Export */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-400">
              All highlights and study notes collected across your Library documents.
            </p>
            {(highlights.length > 0 || notes.length > 0) && (
              <Button variant="indigo" size="sm" icon={Download} onClick={handleExportMarkdown}>
                Export Cheat-Sheet (.md)
              </Button>
            )}
          </div>

          {highlights.length === 0 && notes.length === 0 ? (
            <EmptyState
              icon={Highlighter}
              title="No highlights or notes saved yet"
              description="Open any document in Study Reflow mode and select text to highlight or save personal notes."
              actionLabel="Open Library"
              onAction={() => navigate("/library")}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-mono uppercase tracking-wider text-amber-400 flex items-center gap-2">
                    <Highlighter size={14} />
                    Highlights ({highlights.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 max-h-[520px] overflow-y-auto">
                  {highlights.length === 0 ? (
                    <p className="text-xs text-zinc-500">No highlights saved.</p>
                  ) : (
                    highlights.map((h) => (
                      <div
                        key={h._id}
                        onClick={() => navigate(`/document/${h.documentId}`)}
                        className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-indigo-500/40 cursor-pointer space-y-1 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                          <span className="text-indigo-400 truncate">
                            {docTitleById.get(String(h.documentId)) || "Document"}
                          </span>
                          <span>P.{h.pageNumber || 1}</span>
                        </div>
                        <p className="text-xs text-zinc-200 italic line-clamp-3">
                          &quot;{h.selectedText}&quot;
                        </p>
                        {h.noteText && (
                          <p className="text-[11px] text-emerald-400 font-mono">{h.noteText}</p>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-mono uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                    <MessageSquare size={14} />
                    Personal Notes ({notes.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 max-h-[520px] overflow-y-auto">
                  {notes.length === 0 ? (
                    <p className="text-xs text-zinc-500">No notes saved.</p>
                  ) : (
                    notes.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => navigate(`/document/${n.documentId}`)}
                        className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-indigo-500/40 cursor-pointer space-y-1 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                          <span className="text-indigo-400 truncate">
                            {docTitleById.get(String(n.documentId)) || "Document"}
                          </span>
                          <span>P.{n.pageNumber || 1}</span>
                        </div>
                        {n.title && <div className="text-xs font-semibold text-zinc-100">{n.title}</div>}
                        <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                          {n.content}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RevisionPage;
