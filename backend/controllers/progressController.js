import mongoose from "mongoose";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { Document } from "../models/Document.js";
import { User } from "../models/User.js";

// @desc    Get reading progress for a document
// @route   GET /api/progress/:documentId
// @access  Private
export const getProgress = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.documentId)) {
      return res.status(400).json({ success: false, error: "Invalid document ID" });
    }
    const progress = await ReadingProgress.findOne({
      userId: req.user._id,
      documentId: req.params.documentId
    });

    if (!progress) {
      return res.status(404).json({ success: false, error: "Progress record not found" });
    }

    res.json({ success: true, data: progress });
  } catch (error) {
    next(error);
  }
};

// @desc    Update debounced reading progress
// @route   PUT /api/progress/:documentId
// @access  Private
export const updateProgress = async (req, res, next) => {
  try {
    const {
      currentPage,
      scrollPositionRatio,
      timeSpentIncrementSeconds,
      videoLastPositionSeconds,
      videoDurationSeconds
    } = req.body;
    const documentId = req.params.documentId;

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({ success: false, error: "Invalid document ID" });
    }

    const doc = await Document.findOne({ _id: documentId, userId: req.user._id });
    if (!doc) {
      return res.status(404).json({ success: false, error: "Document not found" });
    }

    const totalPages = doc.totalPages || 1;
    const pageNum = Math.min(Math.max(1, currentPage || 1), totalPages);
    let completionPercentage = Math.round((pageNum / totalPages) * 100);

    let progress = await ReadingProgress.findOneAndUpdate(
      { userId: req.user._id, documentId },
      { $setOnInsert: { userId: req.user._id, documentId } },
      { new: true, upsert: true }
    );

    const prevCompletion = progress.completionPercentage || 0;
    const prevMinutesBucket = Math.floor((progress.totalTimeSpentSeconds || 0) / 60);

    progress.currentPage = pageNum;
    if (scrollPositionRatio !== undefined) {
      progress.scrollPositionRatio = scrollPositionRatio;
    }

    if (doc.fileType === "youtube") {
      if (typeof videoLastPositionSeconds === "number" && videoLastPositionSeconds >= 0) {
        progress.videoLastPositionSeconds = Math.floor(videoLastPositionSeconds);
      }
      const chapters = Array.isArray(doc.aiChapters) ? doc.aiChapters : [];
      if (chapters.length > 0) {
        const doneCount = chapters.filter((c) => c.completed).length;
        const chapterPct = Math.round((doneCount / chapters.length) * 100);
        const timePct =
          typeof videoDurationSeconds === "number" && videoDurationSeconds > 0 && typeof videoLastPositionSeconds === "number"
            ? Math.min(100, Math.round((videoLastPositionSeconds / videoDurationSeconds) * 100))
            : 0;
        completionPercentage = Math.max(chapterPct, timePct, progress.completionPercentage || 0);
      } else if (typeof videoDurationSeconds === "number" && videoDurationSeconds > 0 && typeof videoLastPositionSeconds === "number") {
        completionPercentage = Math.min(100, Math.round((videoLastPositionSeconds / videoDurationSeconds) * 100));
      } else {
        completionPercentage = progress.completionPercentage || 0;
      }
    }

    progress.completionPercentage = Math.max(prevCompletion, completionPercentage);
    progress.lastReadAt = new Date();

    const safeIncrement =
      typeof timeSpentIncrementSeconds === "number" && timeSpentIncrementSeconds > 0
        ? Math.min(3600, Math.floor(timeSpentIncrementSeconds))
        : 0;

    if (safeIncrement > 0) {
      progress.totalTimeSpentSeconds += safeIncrement;
    }

    await progress.save();

    const newMinutesBucket = Math.floor((progress.totalTimeSpentSeconds || 0) / 60);
    const deltaMinutes = Math.max(0, newMinutesBucket - prevMinutesBucket);

    const userUpdate = {
      $set: { "readingStats.lastActiveDate": new Date() }
    };
    if (deltaMinutes > 0) {
      userUpdate.$inc = { "readingStats.totalReadingTimeMinutes": deltaMinutes };
    }
    if (prevCompletion < 100 && progress.completionPercentage >= 100) {
      const completedCount = await ReadingProgress.countDocuments({
        userId: req.user._id,
        completionPercentage: { $gte: 100 }
      });
      userUpdate.$set["readingStats.documentsCompleted"] = completedCount;
    }

    await User.findByIdAndUpdate(req.user._id, userUpdate);

    res.json({ success: true, data: progress });
  } catch (error) {
    next(error);
  }
};
