import mongoose from "mongoose";

export const APPLICATION_PLATFORMS = [
  "Career Page (Form)",
  "Career Page → Gmail",
  "Naukri.com",
  "LinkedIn",
  "Indeed",
  "Glassdoor",
  "Wellfound / Internshala",
  "Referral / Direct HR",
  "Other"
];

export const APPLICATION_STATUSES = [
  "applied",
  "hr_call",
  "assignment",
  "interview",
  "offer",
  "rejected"
];

export const JOB_TYPES = [
  "Full-Time",
  "Part-Time",
  "Internship",
  "Contract / Freelance"
];

export const WORK_MODES = [
  "Onsite",
  "Remote (WFH)",
  "Hybrid"
];

const jobApplicationSchema = new mongoose.Schema(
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
    roleTitle: {
      type: String,
      default: "Full Stack Developer",
      trim: true
    },
    location: {
      type: String,
      default: "",
      trim: true
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: "Full-Time"
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: "Onsite"
    },
    experienceRequired: {
      type: String,
      default: "",
      trim: true
    },
    appliedDate: {
      type: Date,
      default: Date.now,
      index: true
    },
    appliedPlatform: {
      type: String,
      default: "Career Page (Form)",
      trim: true
    },
    customPlatform: {
      type: String,
      default: "",
      trim: true
    },
    applicationLinkOrEmail: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "applied",
      index: true
    },
    jobDescriptionRaw: {
      type: String,
      default: ""
    },
    detectedSkills: {
      type: [String],
      default: []
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResumeDoc",
      default: null
    },
    resumeTitle: {
      type: String,
      default: "",
      trim: true
    },
    notes: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

jobApplicationSchema.index({ userId: 1, appliedDate: -1 });
jobApplicationSchema.index({ userId: 1, companyName: 1 });

export const JobApplication = mongoose.model("JobApplication", jobApplicationSchema);
