import mongoose from "mongoose";

const cuePointSchema = new mongoose.Schema(
  {
    step: { type: String, required: true, trim: true },
    cue: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const projectPitchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    techStack: [{ type: String, trim: true }],
    pitch60s: { type: String, required: true, trim: true },
    marathiSummary: { type: String, default: "", trim: true }
  },
  { _id: false }
);

const resumeQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    marathiExplanation: { type: String, default: "", trim: true },
    keywords: [{ type: String, trim: true }],
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium"
    },
    category: { type: String, default: "Resume", trim: true }
  },
  { _id: true }
);

const practiceEntrySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    mode: { type: String, default: "standard60s", trim: true },
    wpm: { type: Number, default: 0 },
    fluencyScore: { type: Number, min: 0, max: 100, default: 0 },
    fillerCount: { type: Number, default: 0 },
    durationSec: { type: Number, default: 0 }
  },
  { _id: true }
);

const jdMatchSchema = new mongoose.Schema(
  {
    jobTitle: { type: String, default: "Target Role", trim: true },
    jobDescription: { type: String, required: true },
    matchScore: { type: Number, min: 0, max: 100, default: 0 },
    matchedSkills: [{ type: String, trim: true }],
    missingSkills: [{ type: String, trim: true }],
    tailoredIntro: { type: String, required: true, trim: true },
    quickTips: [{ type: String, trim: true }],
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const selfIntroSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true
    },
    targetRole: {
      type: String,
      default: "Full Stack Developer",
      trim: true
    },
    experienceLevel: {
      type: String,
      enum: ["fresher", "junior", "experienced"],
      default: "junior"
    },
    resumeFileName: {
      type: String,
      default: "",
      trim: true
    },
    rawResumeText: {
      type: String,
      default: ""
    },
    extractedProfile: {
      name: { type: String, default: "" },
      location: { type: String, default: "" },
      education: { type: String, default: "" },
      experienceSummary: { type: String, default: "" },
      skills: [{ type: String, trim: true }],
      projects: [{ type: String, trim: true }]
    },
    scripts: {
      short30s: { type: String, default: "" },
      standard60s: { type: String, default: "" },
      detailed2m: { type: String, default: "" },
      marathiSummary: { type: String, default: "" },
      deliveryTips: [{ type: String, trim: true }],
      cuePoints: [cuePointSchema]
    },
    projectPitches: [projectPitchSchema],
    crossQuestions: [resumeQuestionSchema],
    hrQuestions: [resumeQuestionSchema],
    atsAudit: {
      score: { type: Number, min: 0, max: 100, default: 75 },
      strengths: [{ type: String, trim: true }],
      improvements: [{ type: String, trim: true }]
    },
    outreach: {
      headline: { type: String, default: "" },
      linkedinAbout: { type: String, default: "" },
      coldEmail: { type: String, default: "" },
      referralDm: { type: String, default: "" }
    },
    jdMatches: [jdMatchSchema],
    practiceHistory: [practiceEntrySchema],
    sourceResumeDocId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResumeDoc",
      default: null
    },
    exportedInterviewSetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSet",
      default: null
    }
  },
  { timestamps: true }
);

export const SelfIntro = mongoose.model("SelfIntro", selfIntroSchema);
