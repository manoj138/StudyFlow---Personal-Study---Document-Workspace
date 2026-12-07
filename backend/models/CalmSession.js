import mongoose from "mongoose";

const simulatorItemResultSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    reactionTimeSec: { type: Number, default: 0 },
    spokenText: { type: String, default: "", trim: true },
    easyPolishedText: { type: String, default: "", trim: true },
    wpm: { type: Number, default: 0 },
    startedWithin5Sec: { type: Boolean, default: false }
  },
  { _id: false }
);

const calmSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    mode: {
      type: String,
      enum: ["freeze_drill", "simulator"],
      default: "simulator"
    },
    questionsCount: { type: Number, default: 0 },
    avgReactionTimeSec: { type: Number, default: 0 },
    calmnessScore: { type: Number, min: 0, max: 100, default: 0 },
    results: [simulatorItemResultSchema]
  },
  { timestamps: true }
);

export const CalmSession = mongoose.model("CalmSession", calmSessionSchema);
