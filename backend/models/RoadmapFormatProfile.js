import mongoose from "mongoose";

const roadmapPromptEntrySchema = new mongoose.Schema(
  {
    promptText: { type: String, default: "" },
    updatedAt: { type: Date, default: null }
  },
  { _id: false }
);

const roadmapFormatProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    prompts: {
      md: { type: roadmapPromptEntrySchema, default: () => ({}) },
      txt: { type: roadmapPromptEntrySchema, default: () => ({}) },
      docx: { type: roadmapPromptEntrySchema, default: () => ({}) },
      pdf: { type: roadmapPromptEntrySchema, default: () => ({}) }
    }
  },
  { timestamps: true }
);

export const RoadmapFormatProfile = mongoose.model(
  "RoadmapFormatProfile",
  roadmapFormatProfileSchema
);
