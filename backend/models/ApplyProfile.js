import mongoose from "mongoose";

const savedApplicationItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["form_answer", "cover_letter", "hr_email"],
      required: true
    },
    companyName: { type: String, default: "", trim: true },
    roleTitle: { type: String, default: "", trim: true },
    promptOrQuestion: { type: String, default: "", trim: true },
    subjectLine: { type: String, default: "", trim: true },
    primaryOutput: { type: String, required: true, trim: true },
    shortOutput: { type: String, default: "", trim: true }
  },
  { _id: true, timestamps: true }
);

const applyProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    vault: {
      fullName: { type: String, default: "", trim: true },
      email: { type: String, default: "", trim: true },
      phone: { type: String, default: "", trim: true },
      location: { type: String, default: "", trim: true },
      linkedinUrl: { type: String, default: "", trim: true },
      githubUrl: { type: String, default: "", trim: true },
      portfolioUrl: { type: String, default: "", trim: true },
      leetcodeUrl: { type: String, default: "", trim: true },
      resumeDriveUrl: { type: String, default: "", trim: true },
      degree: { type: String, default: "", trim: true },
      college: { type: String, default: "", trim: true },
      graduationYear: { type: String, default: "", trim: true },
      experienceSummary: { type: String, default: "", trim: true },
      skillsSummary: { type: String, default: "", trim: true },
      projectHighlight: { type: String, default: "", trim: true },
      currentCtc: { type: String, default: "", trim: true },
      expectedCtc: { type: String, default: "", trim: true },
      noticePeriod: { type: String, default: "Immediate Joiner", trim: true },
      relocation: { type: String, default: "Open to relocate / onsite / hybrid", trim: true }
    },
    savedItems: [savedApplicationItemSchema]
  },
  { timestamps: true }
);

export const ApplyProfile = mongoose.model("ApplyProfile", applyProfileSchema);
