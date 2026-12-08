import mongoose from "mongoose";

const toggleBulletSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    visible: { type: Boolean, default: true }
  },
  { _id: false }
);

const skillGroupSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    skills: [{ type: String, trim: true }],
    visible: { type: Boolean, default: true }
  },
  { _id: false }
);

const experienceItemSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true },
    company: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    duration: { type: String, default: "", trim: true },
    bullets: [toggleBulletSchema],
    visible: { type: Boolean, default: true }
  },
  { _id: false }
);

const projectItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    techStack: { type: String, default: "", trim: true },
    linkUrl: { type: String, default: "", trim: true },
    bullets: [toggleBulletSchema],
    visible: { type: Boolean, default: true }
  },
  { _id: false }
);

const educationItemSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true },
    institution: { type: String, default: "", trim: true },
    year: { type: String, default: "", trim: true },
    score: { type: String, default: "", trim: true },
    visible: { type: Boolean, default: true }
  },
  { _id: false }
);

const certificationItemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    visible: { type: Boolean, default: true }
  },
  { _id: false }
);

const resumeDocSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, "Resume title is required"],
      trim: true
    },
    targetRole: {
      type: String,
      default: "Full Stack MERN Developer",
      trim: true
    },
    isMaster: {
      type: Boolean,
      default: false
    },
    parentResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResumeDoc",
      default: null
    },
    templateStyle: {
      type: String,
      enum: ["classic", "modern"],
      default: "classic"
    },
    density: {
      type: String,
      enum: ["comfortable", "balanced", "compact"],
      default: "balanced"
    },
    basics: {
      fullName: { type: String, default: "", trim: true },
      headline: { type: String, default: "Full Stack MERN Developer", trim: true },
      email: { type: String, default: "", trim: true },
      phone: { type: String, default: "", trim: true },
      location: { type: String, default: "", trim: true },
      linkedinUrl: { type: String, default: "", trim: true },
      githubUrl: { type: String, default: "", trim: true },
      portfolioUrl: { type: String, default: "", trim: true }
    },
    summary: {
      type: String,
      default: "",
      trim: true
    },
    showSummary: {
      type: Boolean,
      default: true
    },
    sectionOrder: {
      type: [String],
      default: ["summary", "skills", "experience", "projects", "education", "certifications"]
    },
    skillGroups: [skillGroupSchema],
    experience: [experienceItemSchema],
    projects: [projectItemSchema],
    education: [educationItemSchema],
    certifications: [certificationItemSchema]
  },
  { timestamps: true }
);

export const ResumeDoc = mongoose.model("ResumeDoc", resumeDocSchema);
