import mongoose from "mongoose";

const codingDrillProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    drillId: {
      type: String,
      required: true,
      trim: true
    },
    stackId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    track: {
      type: String,
      default: "javascript",
      trim: true,
      index: true
    },
    mode: {
      type: String,
      enum: ["write_scratch", "bug_hunt", "fill_logic"],
      required: true
    },
    attempts: {
      type: Number,
      default: 0
    },
    passedCount: {
      type: Number,
      default: 0
    },
    firstTryPasses: {
      type: Number,
      default: 0
    },
    bestDurationSeconds: {
      type: Number,
      default: null
    },
    lastDurationSeconds: {
      type: Number,
      default: 0
    },
    pasteBlockedCount: {
      type: Number,
      default: 0
    },
    hintsUsedCount: {
      type: Number,
      default: 0
    },
    lastSubmittedCode: {
      type: String,
      default: ""
    },
    lastPassed: {
      type: Boolean,
      default: false
    },
    lastPracticedAt: {
      type: Date,
      default: null
    },
    nextReviewDate: {
      type: Date,
      default: Date.now
    },
    intervalDays: {
      type: Number,
      default: 0
    },
    easeFactor: {
      type: Number,
      default: 2.5
    }
  },
  { timestamps: true }
);

codingDrillProgressSchema.index({ userId: 1, drillId: 1 }, { unique: true });
codingDrillProgressSchema.index({ userId: 1, stackId: 1 });

export const CodingDrillProgress = mongoose.model("CodingDrillProgress", codingDrillProgressSchema);
