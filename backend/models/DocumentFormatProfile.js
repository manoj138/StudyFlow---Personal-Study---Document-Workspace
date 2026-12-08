import mongoose from "mongoose";

const promptEntrySchema = new mongoose.Schema(
  {
    promptText: { type: String, default: "" },
    updatedAt: { type: Date, default: null }
  },
  { _id: false }
);

const documentFormatProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    prompts: {
      md: { type: promptEntrySchema, default: () => ({}) },
      txt: { type: promptEntrySchema, default: () => ({}) },
      docx: { type: promptEntrySchema, default: () => ({}) },
      pdf: { type: promptEntrySchema, default: () => ({}) }
    }
  },
  { timestamps: true }
);

export const DocumentFormatProfile = mongoose.model(
  "DocumentFormatProfile",
  documentFormatProfileSchema
);
