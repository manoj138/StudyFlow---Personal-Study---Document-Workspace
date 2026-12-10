import mongoose from "mongoose";

const customCodingDrillSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    stackId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    stackName: {
      type: String,
      default: "Custom Stack",
      trim: true
    },
    track: {
      type: String,
      default: "javascript",
      trim: true,
      index: true
    },
    language: {
      type: String,
      enum: ["javascript", "typescript"],
      default: "javascript"
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    mode: {
      type: String,
      enum: ["write_scratch", "bug_hunt", "fill_logic"],
      default: "write_scratch"
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium"
    },
    estimatedMinutes: {
      type: Number,
      default: 10
    },
    prompt: {
      type: String,
      required: true
    },
    marathiExplanation: {
      type: String,
      default: ""
    },
    functionName: {
      type: String,
      default: ""
    },
    starterCode: {
      type: String,
      required: true
    },
    referenceSolution: {
      type: String,
      required: true
    },
    hints: {
      type: [String],
      default: []
    },
    testSuiteCode: {
      type: String,
      required: true
    },
    sourceType: {
      type: String,
      enum: ["vibe", "markdown"],
      default: "vibe"
    },
    sourceSnippet: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

customCodingDrillSchema.index({ userId: 1, stackId: 1, createdAt: -1 });

export const CustomCodingDrill = mongoose.model("CustomCodingDrill", customCodingDrillSchema);
