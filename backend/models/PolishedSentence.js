import mongoose from "mongoose";

const mistakeFixSchema = new mongoose.Schema(
  {
    from: { type: String, default: "", trim: true },
    to: { type: String, default: "", trim: true },
    reason: { type: String, default: "", trim: true },
    reasonMarathi: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const polishedSentenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    topic: {
      type: String,
      default: "General Speaking",
      trim: true
    },
    originalText: {
      type: String,
      required: [true, "Original sentence is required"],
      trim: true
    },
    easyEnglish: {
      type: String,
      required: [true, "Easy English sentence is required"],
      trim: true
    },
    proEnglish: {
      type: String,
      default: "",
      trim: true
    },
    mistakesFixed: [mistakeFixSchema],
    meaning: {
      type: String,
      default: "",
      trim: true
    },
    marathiMeaning: {
      type: String,
      default: "",
      trim: true
    },
    practiceCount: {
      type: Number,
      default: 1
    }
  },
  { timestamps: true }
);

export const PolishedSentence = mongoose.model("PolishedSentence", polishedSentenceSchema);
