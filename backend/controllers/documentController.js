import path from "path";
import fs from "fs";
import { Document } from "../models/Document.js";
import { DocumentFormatProfile } from "../models/DocumentFormatProfile.js";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { Bookmark } from "../models/Bookmark.js";
import { Highlight } from "../models/Highlight.js";
import { Note } from "../models/Note.js";
import { processUploadedDocument, generateDocumentStudyPack } from "../services/documentProcessorService.js";
import { fetchYouTubeMetadata, generateYouTubeAINotes } from "../services/youtubeService.js";
import {
  DOCUMENT_FORMAT_PRESETS,
  CANONICAL_AUTHORING_PROMPT,
  FILE_TYPE_FORMAT_PROMPTS,
  VALID_FILE_TYPES
} from "../data/documentFormatPresets.js";

// @desc    Import YouTube video URL and generate AI notes & timestamps
// @route   POST /api/documents/import-youtube
// @access  Private
export const importYouTubeDocument = async (req, res, next) => {
  try {
    const { youtubeUrl, subjectId, customTitle } = req.body;
    if (!youtubeUrl) {
      return res.status(400).json({ success: false, error: "YouTube URL is required" });
    }

    if (!subjectId) {
      return res.status(400).json({ success: false, error: "Subject ID is required" });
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
      completionPercentage: 0
    });

    // Generate AI Notes, Chapters & Flashcards
    const aiData = await generateYouTubeAINotes(docTitle, ytData.videoId);

    newDoc.extractedText = aiData.extractedText;
    newDoc.aiSummary = aiData.aiSummary;
    newDoc.aiKeyPoints = aiData.aiKeyPoints;
    newDoc.aiChapters = aiData.aiChapters;
    newDoc.aiFlashcards = aiData.aiFlashcards;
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
    if (!subjectId) {
      return res.status(400).json({ success: false, error: "Subject ID is required" });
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
      query.subjectId = subjectId;
    }

    if (search) {
      query.title = { $regex: search, $options: "i" };
    }

    let sortOption = { createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };
    if (sort === "title") sortOption = { title: 1 };

    const excludeFields = includeFlashcards === "1"
      ? "-extractedText -rawSourceText -aiChapters"
      : "-extractedText -rawSourceText -aiFlashcards -aiChapters";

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

    // Auto-reparse uploaded file documents if old placeholder or broken code blocks exist
    if (
      document.fileType !== "youtube" &&
      document.fileUrl &&
      (!document.extractedText ||
        document.extractedText === "Document content extracted for reading." ||
        document.extractedText.includes("glass-card p-4 rounded-xl border-l-4") ||
        document.extractedText.includes("<code>let</code>") ||
        document.extractedText.includes("<code>const</code>") ||
        document.extractedText.includes("<code>var</code>") ||
        (document.extractedText.includes("studyflow-code-block") && /[\u0900-\u097F]/.test(document.extractedText)) ||
        (document.extractedText.includes("↓") && !document.extractedText.includes("my-2.5 pl-4 flex items-center")) ||
        document.extractedText.includes('justify-center my-3') ||
        document.extractedText.includes('space-y-1 leading-relaxed"></div>') ||
        document.extractedText.includes('rounded-xl font-mono text-xs text-indigo-300 space-y-1 leading-relaxed"></div>'))
    ) {
      const filePath = path.join(process.cwd(), document.fileUrl);
      if (fs.existsSync(filePath)) {
        const processed = await processUploadedDocument(filePath, document.fileType);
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
    if (document.fileUrl) {
      const relativePath = document.fileUrl.replace(/^\//, "");
      const filePath = path.join(process.cwd(), relativePath);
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

    let profile = await DocumentFormatProfile.findOne({ userId: req.user._id });
    if (!profile) {
      profile = await DocumentFormatProfile.create({ userId: req.user._id });
    }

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
    const fullPath = cleanFileRel ? path.join(process.cwd(), cleanFileRel) : "";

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
