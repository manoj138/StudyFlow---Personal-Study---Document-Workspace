import mongoose from "mongoose";
import { Bookmark } from "../models/Bookmark.js";
import { Highlight } from "../models/Highlight.js";
import { Note } from "../models/Note.js";
import { Document } from "../models/Document.js";

const verifyOwnedDocument = async (documentId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(documentId)) return null;
  return Document.findOne({ _id: documentId, userId }).select("_id").lean();
};

// --- BOOKMARKS ---
export const getBookmarks = async (req, res, next) => {
  try {
    const query = { userId: req.user._id };
    if (req.params.documentId) {
      if (!mongoose.Types.ObjectId.isValid(req.params.documentId)) {
        return res.status(400).json({ success: false, error: "Invalid document ID" });
      }
      query.documentId = req.params.documentId;
    }
    const bookmarks = await Bookmark.find(query).sort({ pageNumber: 1 });
    res.json({ success: true, data: bookmarks });
  } catch (error) {
    next(error);
  }
};

export const createBookmark = async (req, res, next) => {
  try {
    const { documentId, pageNumber, title, noteSnippet } = req.body;
    const owned = await verifyOwnedDocument(documentId, req.user._id);
    if (!owned) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }
    const bookmark = await Bookmark.create({
      userId: req.user._id,
      documentId,
      pageNumber,
      title: title || `Bookmark Page ${pageNumber}`,
      noteSnippet: noteSnippet || ""
    });
    res.status(201).json({ success: true, data: bookmark });
  } catch (error) {
    next(error);
  }
};

export const deleteBookmark = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: "Bookmark not found" });
    }
    const deleted = await Bookmark.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Bookmark not found" });
    }
    res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    next(error);
  }
};

// --- HIGHLIGHTS ---
export const getHighlights = async (req, res, next) => {
  try {
    const query = { userId: req.user._id };
    if (req.params.documentId) {
      if (!mongoose.Types.ObjectId.isValid(req.params.documentId)) {
        return res.status(400).json({ success: false, error: "Invalid document ID" });
      }
      query.documentId = req.params.documentId;
    }
    const highlights = await Highlight.find(query).sort({ pageNumber: 1 });
    res.json({ success: true, data: highlights });
  } catch (error) {
    next(error);
  }
};

export const createHighlight = async (req, res, next) => {
  try {
    const { documentId, pageNumber, selectedText, color, noteText } = req.body;
    const owned = await verifyOwnedDocument(documentId, req.user._id);
    if (!owned) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }
    const highlight = await Highlight.create({
      userId: req.user._id,
      documentId,
      pageNumber,
      selectedText,
      color: color || "yellow",
      noteText: noteText || ""
    });
    res.status(201).json({ success: true, data: highlight });
  } catch (error) {
    next(error);
  }
};

export const deleteHighlight = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: "Highlight not found" });
    }
    const deleted = await Highlight.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Highlight not found" });
    }
    res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    next(error);
  }
};

export const updateHighlight = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: "Highlight not found" });
    }
    const updates = {};
    if (req.body.color !== undefined) updates.color = req.body.color;
    if (req.body.noteText !== undefined) updates.noteText = String(req.body.noteText || "");

    const highlight = await Highlight.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!highlight) {
      return res.status(404).json({ success: false, error: "Highlight not found" });
    }
    res.json({ success: true, data: highlight });
  } catch (error) {
    next(error);
  }
};

// --- PERSONAL NOTES ---
export const getNotes = async (req, res, next) => {
  try {
    const query = { userId: req.user._id };
    if (req.params.documentId) {
      if (!mongoose.Types.ObjectId.isValid(req.params.documentId)) {
        return res.status(400).json({ success: false, error: "Invalid document ID" });
      }
      query.documentId = req.params.documentId;
    }
    const notes = await Note.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: notes });
  } catch (error) {
    next(error);
  }
};

export const createNote = async (req, res, next) => {
  try {
    const { documentId, pageNumber, timestampSeconds, timestampLabel, title, content } = req.body;
    const owned = await verifyOwnedDocument(documentId, req.user._id);
    if (!owned) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }
    const note = await Note.create({
      userId: req.user._id,
      documentId,
      pageNumber: pageNumber || 1,
      timestampSeconds: typeof timestampSeconds === "number" ? Math.max(0, Math.floor(timestampSeconds)) : null,
      timestampLabel: timestampLabel ? String(timestampLabel).trim() : "",
      title: title || "Untitled Note",
      content
    });
    res.status(201).json({ success: true, data: note });
  } catch (error) {
    next(error);
  }
};

export const updateNote = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }
    const updates = {};
    if (req.body.title !== undefined) updates.title = String(req.body.title || "").trim() || "Untitled Note";
    if (req.body.content !== undefined) updates.content = req.body.content;

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!note) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }
    res.json({ success: true, data: note });
  } catch (error) {
    next(error);
  }
};

export const deleteNote = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }
    const deleted = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }
    res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    next(error);
  }
};
