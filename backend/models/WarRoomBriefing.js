import mongoose from "mongoose";

const weakQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    marathiHint: { type: String, default: "", trim: true },
    category: { type: String, default: "Technical", trim: true },
    lastScore: { type: Number, default: null },
    reviewed: { type: Boolean, default: false }
  },
  { _id: true }
);

const trapQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    crispAnswer: { type: String, required: true, trim: true },
    avoidMistake: { type: String, default: "", trim: true },
    marathiHint: { type: String, default: "", trim: true },
    reviewed: { type: Boolean, default: false }
  },
  { _id: true }
);

const projectDefenseSchema = new mongoose.Schema(
  {
    projectName: { type: String, required: true, trim: true },
    pitch: { type: String, required: true, trim: true },
    toughCrossQuestion: { type: String, default: "", trim: true },
    suggestedAnswer: { type: String, default: "", trim: true }
  },
  { _id: true }
);

const checklistItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false }
  },
  { _id: true }
);

const warRoomBriefingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    companyName: {
      type: String,
      required: true,
      trim: true
    },
    targetRole: {
      type: String,
      default: "Full Stack / Software Developer",
      trim: true
    },
    minutesAvailable: {
      type: Number,
      enum: [15, 30, 60],
      default: 30
    },
    jobDescription: {
      type: String,
      default: ""
    },
    matchedKeywords: [{ type: String, trim: true }],
    openingHook: {
      script30s: { type: String, default: "" },
      cueBullets: [{ type: String, trim: true }]
    },
    weakQuestions: [weakQuestionSchema],
    trapQuestions: [trapQuestionSchema],
    projectDefense: [projectDefenseSchema],
    relatedDocs: [
      {
        documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document" },
        title: { type: String, default: "" },
        fileType: { type: String, default: "" }
      }
    ],
    questionsToAskHr: [{ type: String, trim: true }],
    calmAnchor: {
      type: String,
      default: "If I blank out: 'Great question — let me organize my thoughts for 2 seconds and walk through it step by step.'"
    },
    checklist: [checklistItemSchema]
  },
  { timestamps: true }
);

warRoomBriefingSchema.index({ userId: 1, createdAt: -1 });

export const WarRoomBriefing = mongoose.model("WarRoomBriefing", warRoomBriefingSchema);
