import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { Document } from "../models/Document.js";
import { Subject } from "../models/Subject.js";
import { DocumentFormatProfile } from "../models/DocumentFormatProfile.js";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { User } from "../models/User.js";
import { Bookmark } from "../models/Bookmark.js";
import { Highlight } from "../models/Highlight.js";
import { Note } from "../models/Note.js";
import { processUploadedDocument, generateDocumentStudyPack } from "../services/documentProcessorService.js";
import { fetchYouTubeMetadata, generateYouTubeAINotes, parseTimestampToSeconds, formatSecondsToTimestamp } from "../services/youtubeService.js";
import {
  DOCUMENT_FORMAT_PRESETS,
  CANONICAL_AUTHORING_PROMPT,
  FILE_TYPE_FORMAT_PROMPTS,
  VALID_FILE_TYPES
} from "../data/documentFormatPresets.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, "..");

const looksLikeMarkdownNotes = (text = "") => {
  const trimmed = String(text || "").trim();
  if (!trimmed) return false;
  const hasMdHeadings = /^#{1,4}\s+/m.test(trimmed);
  const hasCodeFence = /```[a-zA-Z0-9_-]*[\r\n]/.test(trimmed);
  const hasPipeTable = /^\|\s*[^|]+\|/m.test(trimmed);
  const hasTimestampTranscriptLines = (trimmed.match(/^\[\d{1,2}:\d{2}(?::\d{2})?\]/gm) || []).length >= 2;
  if (hasTimestampTranscriptLines && !hasCodeFence) return false;
  return hasMdHeadings || hasCodeFence || hasPipeTable;
};

const extractChaptersFromMarkdown = (mdText = "") => {
  const chapters = [];
  const lines = String(mdText || "").split(/\r?\n/);
  const regex = /^(?:#{1,4}\s*)?(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?)\s*[-–:\s]*(.+)$/;
  for (const line of lines) {
    const m = line.trim().match(regex);
    if (m) {
      const ts = m[1];
      const sec = parseTimestampToSeconds(ts);
      chapters.push({
        timestamp: formatSecondsToTimestamp(sec),
        seconds: sec,
        title: m[2].trim().slice(0, 100),
        description: "",
        completed: false
      });
    }
  }
  return chapters;
};

// @desc    Import YouTube video URL and generate AI notes & timestamps
// @route   POST /api/documents/import-youtube
// @access  Private
export const importYouTubeDocument = async (req, res, next) => {
  try {
    const {
      youtubeUrl,
      subjectId,
      customTitle,
      customNotes = "",
      languageMode = "english"
    } = req.body;
    if (!youtubeUrl) {
      return res.status(400).json({ success: false, error: "YouTube URL is required" });
    }

    if (!subjectId || !mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({ success: false, error: "Valid Subject ID is required" });
    }
    const ownedYtSubject = await Subject.findOne({ _id: subjectId, userId: req.user._id }).select("_id").lean();
    if (!ownedYtSubject) {
      return res.status(404).json({ success: false, error: "Subject track not found" });
    }

    // Fetch YouTube Metadata (Video ID, Title, Thumbnail)
    const ytData = await fetchYouTubeMetadata(youtubeUrl);
    const docTitle = customTitle || ytData.title;

    // Create Document record
    const newDoc = await Document.create({
      userId: req.user._id,
      subjectId,
      title: docTitle,
      fileUrl: ytData.embedUrl,
      fileType: "youtube",
      youtubeUrl,
      youtubeVideoId: ytData.videoId,
      youtubeThumbnail: ytData.thumbnailUrl,
      processingStatus: "processing",
      processingProgress: 40
    });

    // Initialize reading progress
    await ReadingProgress.create({
      userId: req.user._id,
      documentId: newDoc._id,
      currentPage: 1,
      scrollPositionRatio: 0,
      completionPercentage: 0,
      videoLastPositionSeconds: 0
    });

    const trimmedCustom = String(customNotes || "").trim();

    if (trimmedCustom && looksLikeMarkdownNotes(trimmedCustom)) {
      const processed = await processUploadedDocument(null, "md", {
        formatPreset: "preserve_editorial",
        title: docTitle,
        rawSourceTextOverride: trimmedCustom
      });
      const extractedChapters = extractChaptersFromMarkdown(trimmedCustom);
      newDoc.rawSourceText = processed.rawSourceText || trimmedCustom;
      newDoc.extractedText = processed.extractedText;
      newDoc.totalPages = processed.totalPages || 1;
      newDoc.toc = processed.toc || [];
      newDoc.aiChapters = extractedChapters;
      if (processed.studyPack) {
        newDoc.aiSummary = processed.studyPack.aiSummary || `Custom study notes attached for ${docTitle}.`;
        newDoc.aiKeyPoints = processed.studyPack.aiKeyPoints || [];
        newDoc.aiFlashcards = processed.studyPack.aiFlashcards || [];
      }
      newDoc.hasRealTranscript = true;
    } else {
      // Generate AI Notes, Chapters & Flashcards (auto-fetching real YouTube transcript when available)
      const aiData = await generateYouTubeAINotes(docTitle, ytData.videoId, {
        transcriptText: trimmedCustom,
        languageMode: languageMode === "bilingual_marathi" ? "bilingual_marathi" : "english"
      });

      newDoc.extractedText = aiData.extractedText;
      newDoc.aiSummary = aiData.aiSummary;
      newDoc.aiKeyPoints = aiData.aiKeyPoints;
      newDoc.aiChapters = aiData.aiChapters;
      newDoc.aiFlashcards = aiData.aiFlashcards;
      newDoc.hasRealTranscript = Boolean(aiData.hasRealTranscript);
      if (aiData.rawTranscript) {
        newDoc.rawSourceText = aiData.rawTranscript;
      }
    }

    newDoc.processingStatus = "ready";
    newDoc.processingProgress = 100;
    await newDoc.save();

    res.status(201).json({
      success: true,
      data: newDoc
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload document and process content
// @route   POST /api/documents/upload
// @access  Private
export const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "Please upload a document file" });
    }

    const {
      subjectId,
      title,
      formatPreset = "preserve_editorial",
      customFormatPrompt = "",
      generateFlashcards = "false"
    } = req.body;
    if (!subjectId || !mongoose.Types.ObjectId.isValid(subjectId)) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch {}
      }
      return res.status(400).json({ success: false, error: "Valid Subject ID is required" });
    }
    const ownedDocSubject = await Subject.findOne({ _id: subjectId, userId: req.user._id }).select("_id").lean();
    if (!ownedDocSubject) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch {}
      }
      return res.status(404).json({ success: false, error: "Subject track not found" });
    }

    const wantsFlashcards = generateFlashcards === true || generateFlashcards === "true";
    const validPreset = wantsFlashcards
      ? "study_flashcards"
      : ["preserve_editorial", "clean_structured", "study_flashcards", "custom"].includes(formatPreset)
      ? formatPreset
      : "preserve_editorial";

    const ext = path.extname(req.file.originalname).substring(1).toLowerCase();
    const fileUrl = `/uploads/${req.file.filename}`;
    const docTitle = title || req.file.originalname;

    // Create initial document record with 'processing' status
    const newDoc = await Document.create({
      userId: req.user._id,
      subjectId,
      title: docTitle,
      fileUrl,
      fileType: ext,
      fileSizeBytes: req.file.size,
      formatPreset: validPreset,
      customFormatPrompt: String(customFormatPrompt || "").trim(),
      processingStatus: "processing",
      processingProgress: 30
    });

    // Initialize reading progress record
    await ReadingProgress.create({
      userId: req.user._id,
      documentId: newDoc._id,
      currentPage: 1,
      scrollPositionRatio: 0,
      completionPercentage: 0
    });

    // Run text extraction & format-locked normalization
    const processedData = await processUploadedDocument(req.file.path, ext, {
      formatPreset: validPreset,
      customFormatPrompt: String(customFormatPrompt || "").trim(),
      title: docTitle
    });

    newDoc.rawSourceText = processedData.rawSourceText || "";
    newDoc.extractedText = processedData.extractedText;
    newDoc.totalPages = processedData.totalPages;
    newDoc.toc = processedData.toc;
    if (processedData.studyPack) {
      newDoc.aiSummary = processedData.studyPack.aiSummary || "";
      newDoc.aiKeyPoints = processedData.studyPack.aiKeyPoints || [];
      newDoc.aiFlashcards = processedData.studyPack.aiFlashcards || [];
    }
    newDoc.processingStatus = "ready";
    newDoc.processingProgress = 100;
    await newDoc.save();

    // Emit Socket.IO event if gateway available
    const io = req.app.get("io");
    if (io) {
      io.to(`doc_${newDoc._id}`).emit("document_ready", { documentId: newDoc._id, status: "ready" });
    }

    res.status(201).json({
      success: true,
      data: newDoc
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch {}
    }
    next(error);
  }
};

// @desc    Get user documents with filtering & search
// @route   GET /api/documents
// @access  Private
export const getDocuments = async (req, res, next) => {
  try {
    const { subjectId, search, sort, includeFlashcards } = req.query;
    const query = { userId: req.user._id };

    if (subjectId) {
      if (!mongoose.Types.ObjectId.isValid(subjectId)) {
        return res.status(400).json({ success: false, error: "Invalid subjectId filter" });
      }
      query.subjectId = subjectId;
    }

    if (search) {
      const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.title = { $regex: safeSearch, $options: "i" };
    }

    let sortOption = { createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };
    if (sort === "title") sortOption = { title: 1 };

    const excludeFields = includeFlashcards === "1"
      ? "-extractedText -rawSourceText"
      : "-extractedText -rawSourceText -aiFlashcards";

    const documents = await Document.find(query)
      .select(excludeFields)
      .populate("subjectId", "name color icon")
      .sort(sortOption);

    // Fetch progress for each document
    const docIds = documents.map((doc) => doc._id);
    const progressRecords = await ReadingProgress.find({
      userId: req.user._id,
      documentId: { $in: docIds }
    });

    const progressMap = {};
    progressRecords.forEach((p) => {
      progressMap[p.documentId.toString()] = p;
    });

    const documentsWithProgress = documents.map((doc) => {
      const docObj = doc.toObject();
      docObj.progress = progressMap[doc._id.toString()] || null;
      return docObj;
    });

    res.json({ success: true, data: documentsWithProgress });
  } catch (error) {
    next(error);
  }
};

// @desc    Get document details by ID
// @route   GET /api/documents/:id
// @access  Private
export const getDocumentById = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).populate("subjectId", "name color icon");

    if (!document) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }

    // Auto-reparse YouTube documents if old static text-white classes exist
    if (document.fileType === "youtube" && document.extractedText && document.extractedText.includes('<strong class="font-bold text-white">')) {
      const updatedAiData = await generateYouTubeAINotes(document.title, document.youtubeVideoId || "course");
      document.extractedText = updatedAiData.extractedText;
      if (updatedAiData.aiSummary) document.aiSummary = updatedAiData.aiSummary;
      if (updatedAiData.aiKeyPoints?.length) document.aiKeyPoints = updatedAiData.aiKeyPoints;
      if (updatedAiData.aiChapters?.length) document.aiChapters = updatedAiData.aiChapters;
      if (updatedAiData.aiFlashcards?.length) document.aiFlashcards = updatedAiData.aiFlashcards;
      await document.save();
    }

    // Auto-reparse uploaded file documents ONLY when genuinely unparsed or broken legacy HTML exists
    const codeBlockMatches = document.extractedText?.match(/<pre class="studyflow-code-block[\s\S]*?<\/pre>/g) || [];
    const hasMarathiInsideCodeBlock = codeBlockMatches.some((blk) => /[\u0900-\u097F]/.test(blk));

    const hasLeakedInlinePlaceholder =
      typeof document.extractedText === "string" &&
      (document.extractedText.includes("<<<INLINE_CODE_") ||
        document.extractedText.includes("&lt;&lt;&lt;INLINE_CODE_"));

    if (
      document.fileType !== "youtube" &&
      (document.fileUrl || (hasLeakedInlinePlaceholder && document.rawSourceText)) &&
      (!document.extractedText ||
        hasLeakedInlinePlaceholder ||
        document.extractedText === "Document content extracted for reading." ||
        document.extractedText.includes("glass-card p-4 rounded-xl border-l-4") ||
        document.extractedText.includes("<code>let</code>") ||
        document.extractedText.includes("<code>const</code>") ||
        document.extractedText.includes("<code>var</code>") ||
        hasMarathiInsideCodeBlock ||
        document.extractedText.includes('justify-center my-3') ||
        document.extractedText.includes('space-y-1 leading-relaxed"></div>') ||
        document.extractedText.includes('rounded-xl font-mono text-xs text-indigo-300 space-y-1 leading-relaxed"></div>'))
    ) {
      let processed = null;
      if (document.fileUrl) {
        const cleanRelPath = document.fileUrl.replace(/^[/\\]+/, "");
        const filePath = path.join(BACKEND_ROOT, cleanRelPath);
        if (fs.existsSync(filePath)) {
          processed = await processUploadedDocument(filePath, document.fileType, {
            formatPreset: document.formatPreset || "preserve_editorial",
            customFormatPrompt: document.customFormatPrompt || "",
            title: document.title
          });
        }
      }
      if (!processed && document.rawSourceText) {
        processed = await processUploadedDocument(null, document.fileType || "md", {
          formatPreset: document.formatPreset || "preserve_editorial",
          customFormatPrompt: document.customFormatPrompt || "",
          title: document.title,
          rawSourceTextOverride: document.rawSourceText
        });
      }
      if (processed) {
        document.extractedText = processed.extractedText;
        document.totalPages = processed.totalPages;
        document.toc = processed.toc;
        await document.save();
      }
    }

    const progress = await ReadingProgress.findOne({
      userId: req.user._id,
      documentId: document._id
    });

    res.json({
      success: true,
      data: {
        ...document.toObject(),
        progress
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete document
// @route   DELETE /api/documents/:id
// @access  Private
export const deleteDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!document) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }

    // Delete local file if exists
    if (document.fileUrl && document.fileType !== "youtube") {
      const relativePath = document.fileUrl.replace(/^[/\\]+/, "");
      const filePath = path.join(BACKEND_ROOT, relativePath);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await document.deleteOne();
    await ReadingProgress.deleteMany({ documentId: req.params.id, userId: req.user._id });
    await Bookmark.deleteMany({ documentId: req.params.id, userId: req.user._id });
    await Highlight.deleteMany({ documentId: req.params.id, userId: req.user._id });
    await Note.deleteMany({ documentId: req.params.id, userId: req.user._id });

    res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get canonical upload format presets & authoring prompt
// @route   GET /api/documents/format-presets
// @access  Private
export const getFormatPresets = async (req, res) => {
  res.json({
    success: true,
    presets: DOCUMENT_FORMAT_PRESETS,
    authoringPrompt: CANONICAL_AUTHORING_PROMPT
  });
};

const buildFormatPromptResponse = (profileDoc) => {
  const result = {};
  for (const ft of VALID_FILE_TYPES) {
    const def = FILE_TYPE_FORMAT_PROMPTS[ft];
    const saved = profileDoc?.prompts?.[ft];
    const hasCustom = Boolean(saved?.promptText && saved.promptText.trim());
    result[ft] = {
      fileType: ft,
      label: def.label,
      extension: def.extension,
      parserRules: def.parserRules,
      defaultPrompt: def.defaultPrompt,
      promptText: hasCustom ? saved.promptText : def.defaultPrompt,
      isCustomized: hasCustom,
      updatedAt: saved?.updatedAt || null
    };
  }
  return result;
};

// @desc    Get user's per-file-type (.md, .txt, .docx, .pdf) format prompts
// @route   GET /api/documents/format-prompts
// @access  Private
export const getFormatPrompts = async (req, res, next) => {
  try {
    const profile = await DocumentFormatProfile.findOne({ userId: req.user._id });
    res.json({
      success: true,
      prompts: buildFormatPromptResponse(profile)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save custom format prompt for a specific file type (md | txt | docx | pdf)
// @route   PUT /api/documents/format-prompts/:fileType
// @access  Private
export const updateFormatPrompt = async (req, res, next) => {
  try {
    const ft = String(req.params.fileType || "").toLowerCase();
    if (!VALID_FILE_TYPES.includes(ft)) {
      return res.status(400).json({ success: false, error: "Invalid file type. Use md, txt, docx, or pdf." });
    }
    const { promptText } = req.body;
    if (!promptText || !String(promptText).trim()) {
      return res.status(400).json({ success: false, error: "Prompt text cannot be empty." });
    }

    const profile = await DocumentFormatProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $setOnInsert: { userId: req.user._id } },
      { new: true, upsert: true }
    );

    profile.prompts[ft] = {
      promptText: String(promptText).trim(),
      updatedAt: new Date()
    };
    profile.markModified(`prompts.${ft}`);
    await profile.save();

    res.json({
      success: true,
      message: `Saved custom ${FILE_TYPE_FORMAT_PROMPTS[ft].extension.toUpperCase()} prompt!`,
      prompts: buildFormatPromptResponse(profile)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset a specific file type's format prompt back to StudyFlow default
// @route   POST /api/documents/format-prompts/:fileType/reset
// @access  Private
export const resetFormatPrompt = async (req, res, next) => {
  try {
    const ft = String(req.params.fileType || "").toLowerCase();
    if (!VALID_FILE_TYPES.includes(ft)) {
      return res.status(400).json({ success: false, error: "Invalid file type. Use md, txt, docx, or pdf." });
    }

    let profile = await DocumentFormatProfile.findOne({ userId: req.user._id });
    if (profile) {
      profile.prompts[ft] = { promptText: "", updatedAt: null };
      profile.markModified(`prompts.${ft}`);
      await profile.save();
    }

    res.json({
      success: true,
      message: `Reset ${FILE_TYPE_FORMAT_PROMPTS[ft].extension.toUpperCase()} prompt to StudyFlow default.`,
      prompts: buildFormatPromptResponse(profile)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Re-format an existing document with a chosen preset / custom prompt
// @route   POST /api/documents/:id/reformat
// @access  Private
export const reformatDocument = async (req, res, next) => {
  try {
    const { formatPreset = "preserve_editorial", customFormatPrompt = "" } = req.body;
    const document = await Document.findOne({ _id: req.params.id, userId: req.user._id }).populate("subjectId", "name color icon");
    if (!document) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }
    if (document.fileType === "youtube") {
      return res.status(400).json({ success: false, error: "YouTube notes cannot be reformatted as file uploads." });
    }

    const validPreset = ["preserve_editorial", "clean_structured", "study_flashcards", "custom"].includes(formatPreset)
      ? formatPreset
      : "preserve_editorial";

    const cleanFileRel = (document.fileUrl || "").replace(/^[/\\]+/, "");
    const fullPath = cleanFileRel ? path.join(BACKEND_ROOT, cleanFileRel) : "";

    if (!document.rawSourceText && (!fullPath || !fs.existsSync(fullPath))) {
      return res.status(400).json({ success: false, error: "Original document file or raw text is unavailable for reformatting." });
    }

    const processed = await processUploadedDocument(fullPath, document.fileType, {
      formatPreset: validPreset,
      customFormatPrompt: String(customFormatPrompt || "").trim(),
      title: document.title,
      rawSourceTextOverride: document.rawSourceText || ""
    });

    if (processed.rawSourceText && !document.rawSourceText) {
      document.rawSourceText = processed.rawSourceText;
    }
    document.formatPreset = validPreset;
    document.customFormatPrompt = String(customFormatPrompt || "").trim();
    document.extractedText = processed.extractedText;
    document.totalPages = processed.totalPages;
    document.toc = processed.toc;
    if (processed.studyPack) {
      document.aiSummary = processed.studyPack.aiSummary || document.aiSummary;
      document.aiKeyPoints = processed.studyPack.aiKeyPoints || document.aiKeyPoints;
      document.aiFlashcards = processed.studyPack.aiFlashcards || document.aiFlashcards;
    }
    await document.save();

    const progress = await ReadingProgress.findOne({ userId: req.user._id, documentId: document._id });

    res.json({
      success: true,
      message: "Document reformatted with locked format rules.",
      data: { ...document.toObject(), progress }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate Summary, Key Points & Flashcards for a document on demand
// @route   POST /api/documents/:id/study-pack
// @access  Private
export const generateStudyPack = async (req, res, next) => {
  try {
    const document = await Document.findOne({ _id: req.params.id, userId: req.user._id });
    if (!document) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }

    let sourceText = document.rawSourceText || "";
    if (!sourceText && document.extractedText) {
      sourceText = document.extractedText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    }
    if (!sourceText) {
      return res.status(400).json({ success: false, error: "Document has no readable content for flashcards." });
    }

    const pack = await generateDocumentStudyPack(sourceText, document.title);
    document.aiSummary = pack.aiSummary || document.aiSummary;
    document.aiKeyPoints = pack.aiKeyPoints || [];
    document.aiFlashcards = pack.aiFlashcards || [];
    await document.save();

    res.json({
      success: true,
      message: `Generated ${document.aiFlashcards.length} flashcards for "${document.title}".`,
      data: {
        aiSummary: document.aiSummary,
        aiKeyPoints: document.aiKeyPoints,
        aiFlashcards: document.aiFlashcards
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle completion status of a YouTube video chapter and update progress %
// @route   PATCH /api/documents/:id/chapters/:chapterIndex/toggle
// @access  Private
export const toggleYouTubeChapter = async (req, res, next) => {
  try {
    const { id, chapterIndex } = req.params;
    const idx = parseInt(chapterIndex, 10);

    const document = await Document.findOne({ _id: id, userId: req.user._id });
    if (!document) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }
    if (document.fileType !== "youtube") {
      return res.status(400).json({ success: false, error: "Chapter toggles are only available for video notes." });
    }
    if (Number.isNaN(idx) || idx < 0 || idx >= (document.aiChapters?.length || 0)) {
      return res.status(400).json({ success: false, error: "Invalid chapter index." });
    }

    document.aiChapters[idx].completed = !document.aiChapters[idx].completed;
    document.markModified("aiChapters");
    await document.save();

    const totalChapters = document.aiChapters.length;
    const doneChapters = document.aiChapters.filter((c) => c.completed).length;
    const chapterPct = totalChapters > 0 ? Math.round((doneChapters / totalChapters) * 100) : 0;

    const progress = await ReadingProgress.findOneAndUpdate(
      { userId: req.user._id, documentId: document._id },
      {
        $set: {
          completionPercentage: chapterPct,
          lastReadAt: new Date()
        }
      },
      { new: true, upsert: true }
    );

    if (chapterPct >= 100) {
      const completedCount = await ReadingProgress.countDocuments({
        userId: req.user._id,
        completionPercentage: { $gte: 100 }
      });
      await User.findByIdAndUpdate(req.user._id, {
        $set: { "readingStats.documentsCompleted": completedCount }
      });
    }

    res.json({
      success: true,
      data: {
        aiChapters: document.aiChapters,
        progress
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Regenerate YouTube AI Notes (English or Bilingual Marathi) OR attach custom Markdown notes
// @route   POST /api/documents/:id/youtube-regenerate
// @access  Private
export const regenerateYouTubeNotes = async (req, res, next) => {
  try {
    const { mode = "ai", languageMode = "english", customText = "" } = req.body;
    const document = await Document.findOne({ _id: req.params.id, userId: req.user._id }).populate("subjectId", "name color icon");

    if (!document) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }
    if (document.fileType !== "youtube") {
      return res.status(400).json({ success: false, error: "Endpoint is only for YouTube video notes." });
    }

    const trimmedCustom = String(customText || "").trim();

    if (mode === "custom_md") {
      if (!trimmedCustom) {
        return res.status(400).json({ success: false, error: "Please paste your Markdown/text notes first." });
      }
      const processed = await processUploadedDocument(null, "md", {
        formatPreset: "preserve_editorial",
        title: document.title,
        rawSourceTextOverride: trimmedCustom
      });
      document.rawSourceText = processed.rawSourceText || trimmedCustom;
      document.extractedText = processed.extractedText;
      document.totalPages = processed.totalPages || 1;
      document.toc = processed.toc || [];
      if (processed.studyPack) {
        if (processed.studyPack.aiSummary) document.aiSummary = processed.studyPack.aiSummary;
        if (processed.studyPack.aiKeyPoints?.length) document.aiKeyPoints = processed.studyPack.aiKeyPoints;
        if (processed.studyPack.aiFlashcards?.length) document.aiFlashcards = processed.studyPack.aiFlashcards;
      }
      const extractedChapters = extractChaptersFromMarkdown(trimmedCustom);
      if (extractedChapters.length >= 2) {
        document.aiChapters = extractedChapters;
      }
      document.hasRealTranscript = true;
    } else {
      const existingTranscript =
        trimmedCustom || (!looksLikeMarkdownNotes(document.rawSourceText) ? document.rawSourceText : "");
      const aiData = await generateYouTubeAINotes(document.title, document.youtubeVideoId || "course", {
        transcriptText: existingTranscript,
        languageMode: languageMode === "bilingual_marathi" ? "bilingual_marathi" : "english"
      });
      document.extractedText = aiData.extractedText;
      document.toc = [];
      document.aiSummary = aiData.aiSummary;
      document.aiKeyPoints = aiData.aiKeyPoints;
      document.aiChapters = aiData.aiChapters;
      document.aiFlashcards = aiData.aiFlashcards;
      document.hasRealTranscript = Boolean(aiData.hasRealTranscript);
      if (aiData.rawTranscript) {
        document.rawSourceText = aiData.rawTranscript;
      }
    }

    await document.save();
    const progress = await ReadingProgress.findOne({ userId: req.user._id, documentId: document._id });

    res.json({
      success: true,
      message: mode === "custom_md" ? "Attached custom Markdown notes to video!" : "Video study notes regenerated!",
      data: { ...document.toObject(), progress }
    });
  } catch (error) {
    next(error);
  }
};
