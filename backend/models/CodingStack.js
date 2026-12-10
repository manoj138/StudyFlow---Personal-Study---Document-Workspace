import mongoose from "mongoose";

const codingStackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    language: {
      type: String,
      enum: ["javascript", "typescript"],
      default: "javascript"
    },
    color: {
      type: String,
      default: "#6366F1"
    },
    description: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

codingStackSchema.index({ userId: 1, name: 1 });

export const CodingStack = mongoose.model("CodingStack", codingStackSchema);
