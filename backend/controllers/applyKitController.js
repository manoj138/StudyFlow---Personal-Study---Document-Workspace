import mongoose from "mongoose";
import { ApplyProfile } from "../models/ApplyProfile.js";
import { SelfIntro } from "../models/SelfIntro.js";
import { ResumeDoc } from "../models/ResumeDoc.js";
import {
  JobApplication,
  APPLICATION_PLATFORMS,
  APPLICATION_STATUSES,
  JOB_TYPES,
  WORK_MODES
} from "../models/JobApplication.js";
import {
  buildCandidateContext,
  getPersonalizedCallScripts,
  generateApplicationMaterial,
  extractSkillsFromJd
} from "../services/applyKitService.js";

/**
 * Helper to fetch or auto-create user's ApplyProfile with defaults from Resume & Auth
 */
const getOrInitApplyProfile = async (user) => {
  const [existingProfile, latestIntro] = await Promise.all([
    ApplyProfile.findOne({ userId: user._id }),
    SelfIntro.findOne({ userId: user._id }).sort({ createdAt: -1 }).select("-rawResumeText")
  ]);

  if (existingProfile) {
    return { applyProfile: existingProfile, latestIntro };
  }

  const ctx = buildCandidateContext({ vault: {}, selfIntro: latestIntro, user });
  const created = await ApplyProfile.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        vault: {
          fullName: ctx.name,
          email: ctx.email,
          location: ctx.location,
          degree: ctx.degree,
          experienceSummary: ctx.experience,
          skillsSummary: ctx.skills,
          projectHighlight: ctx.project,
          noticePeriod: ctx.noticePeriod,
          relocation: ctx.relocation
        },
        savedItems: []
      }
    },
    { new: true, upsert: true }
  );

  return { applyProfile: created, latestIntro };
};

/**
 * Get Quick Apply Vault, Saved Application Outputs, and Personalized HR Call Scripts
 */
export const getApplyKitData = async (req, res, next) => {
  try {
    const { applyProfile, latestIntro } = await getOrInitApplyProfile(req.user);

    const ctx = buildCandidateContext({
      vault: applyProfile.vault,
      selfIntro: latestIntro,
      user: req.user
    });

    const { incomingSteps, outgoingScripts } = getPersonalizedCallScripts(ctx);

    res.json({
      success: true,
      vault: applyProfile.vault,
      savedItems: (applyProfile.savedItems || []).slice().reverse(),
      hasResumeProfile: !!latestIntro,
      resumeTitle: latestIntro?.title || "",
      incomingCallSteps: incomingSteps,
      outgoingCallScripts: outgoingScripts
    });
  } catch (error) {
    console.error("[Apply Kit Controller - getApplyKitData]:", error);
    next(error);
  }
};

/**
 * Update user's Quick Apply Vault links and profile details
 */
export const updateApplyVault = async (req, res, next) => {
  try {
    const { vault } = req.body;
    if (!vault || typeof vault !== "object") {
      return res.status(400).json({ success: false, error: "Invalid vault payload." });
    }

    const { applyProfile, latestIntro } = await getOrInitApplyProfile(req.user);

    const allowedFields = [
      "fullName", "email", "phone", "location",
      "linkedinUrl", "githubUrl", "portfolioUrl", "leetcodeUrl", "resumeDriveUrl",
      "degree", "college", "graduationYear",
      "experienceSummary", "skillsSummary", "projectHighlight",
      "currentCtc", "expectedCtc", "noticePeriod", "relocation"
    ];

    for (const key of allowedFields) {
      if (vault[key] !== undefined) {
        applyProfile.vault[key] = vault[key] === null ? "" : String(vault[key]).trim();
      }
    }

    await applyProfile.save();

    const ctx = buildCandidateContext({
      vault: applyProfile.vault,
      selfIntro: latestIntro,
      user: req.user
    });
    const { incomingSteps, outgoingScripts } = getPersonalizedCallScripts(ctx);

    res.json({
      success: true,
      message: "Quick Apply Vault updated!",
      vault: applyProfile.vault,
      incomingCallSteps: incomingSteps,
      outgoingCallScripts: outgoingScripts
    });
  } catch (error) {
    console.error("[Apply Kit Controller - updateApplyVault]:", error);
    next(error);
  }
};

/**
 * Generate a ready-to-paste Form Question Answer, Cover Letter, or HR Application Email
 */
export const generateApplyOutput = async (req, res, next) => {
  try {
    const {
      type = "form_answer",
      companyName = "",
      roleTitle = "Full Stack Developer",
      hrName = "Hiring Manager",
      formQuestion = "",
      jobDescription = ""
    } = req.body;

    const safeType = ["form_answer", "cover_letter", "hr_email"].includes(type) ? type : "form_answer";
    if (safeType === "form_answer" && !String(formQuestion || "").trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter or choose the application form question."
      });
    }

    const { applyProfile, latestIntro } = await getOrInitApplyProfile(req.user);
    const ctx = buildCandidateContext({
      vault: applyProfile.vault,
      selfIntro: latestIntro,
      user: req.user
    });

    const generated = await generateApplicationMaterial({
      type,
      companyName,
      roleTitle,
      hrName,
      formQuestion,
      jobDescription,
      ctx
    });

    applyProfile.savedItems.push(generated);
    if (applyProfile.savedItems.length > 30) {
      applyProfile.savedItems = applyProfile.savedItems.slice(-30);
    }
    await applyProfile.save();

    const createdItem = applyProfile.savedItems[applyProfile.savedItems.length - 1];

    res.status(201).json({
      success: true,
      message: "Generated ready-to-paste output!",
      item: createdItem,
      savedItems: applyProfile.savedItems.slice().reverse()
    });
  } catch (error) {
    console.error("[Apply Kit Controller - generateApplyOutput]:", error);
    next(error);
  }
};

/**
 * Delete a saved generated answer/cover letter/email
 */
export const deleteSavedApplyItem = async (req, res, next) => {
  try {
    const applyProfile = await ApplyProfile.findOne({ userId: req.user._id });
    if (!applyProfile) {
      return res.status(404).json({ success: false, error: "Apply profile not found." });
    }

    applyProfile.savedItems = applyProfile.savedItems.filter(
      (item) => String(item._id) !== String(req.params.itemId)
    );
    await applyProfile.save();

    res.json({
      success: true,
      message: "Removed saved item.",
      savedItems: applyProfile.savedItems.slice().reverse()
    });
  } catch (error) {
    console.error("[Apply Kit Controller - deleteSavedApplyItem]:", error);
    next(error);
  }
};

/**
 * List logged job applications with search, status/platform filters & stats
 */
export const getJobApplications = async (req, res, next) => {
  try {
    const { search = "", status = "all", platform = "all", workMode = "all", jobType = "all" } = req.query;

    const allUserApps = await JobApplication.find({ userId: req.user._id })
      .sort({ appliedDate: -1, createdAt: -1 })
      .lean();

    const now = new Date();
    const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);

    let todayCount = 0;
    let thisWeekCount = 0;
    let hrCallCount = 0;
    let interviewCount = 0;
    const platformCounts = {};
    const resumeMap = new Map();

    for (const app of allUserApps) {
      const dt = new Date(app.appliedDate || app.createdAt);
      const appKey = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
      if (appKey === todayKey) todayCount++;
      if (dt >= sevenDaysAgo) thisWeekCount++;
      if (app.status === "hr_call") hrCallCount++;
      if (app.status === "interview" || app.status === "assignment") interviewCount++;

      const plat = app.appliedPlatform === "Other" && app.customPlatform
        ? app.customPlatform
        : app.appliedPlatform || "Other";
      platformCounts[plat] = (platformCounts[plat] || 0) + 1;

      if (app.resumeId || app.resumeTitle) {
        const rKey = String(app.resumeId || app.resumeTitle);
        const rLabel = app.resumeTitle || "Linked Resume";
        const curr = resumeMap.get(rKey) || { resumeId: app.resumeId || null, title: rLabel, applied: 0, shortlisted: 0 };
        curr.applied += 1;
        if (["hr_call", "assignment", "interview", "offer"].includes(app.status)) {
          curr.shortlisted += 1;
        }
        resumeMap.set(rKey, curr);
      }
    }

    const resumeStats = [...resumeMap.values()]
      .map((item) => ({
        ...item,
        shortlistRate: item.applied > 0 ? Math.round((item.shortlisted / item.applied) * 100) : 0
      }))
      .sort((a, b) => b.applied - a.applied);

    const q = String(search || "").trim().toLowerCase();
    const filtered = allUserApps.filter((app) => {
      if (status !== "all" && app.status !== status) return false;
      if (workMode !== "all" && (app.workMode || "Onsite") !== workMode) return false;
      if (jobType !== "all" && (app.jobType || "Full-Time") !== jobType) return false;
      const effectivePlat = app.appliedPlatform === "Other" && app.customPlatform
        ? app.customPlatform
        : app.appliedPlatform;
      if (platform !== "all" && app.appliedPlatform !== platform && effectivePlat !== platform) {
        return false;
      }
      if (q) {
        const hay = `${app.companyName} ${app.roleTitle} ${app.location} ${app.jobType || ""} ${app.workMode || ""} ${app.experienceRequired} ${effectivePlat} ${app.jobDescriptionRaw} ${(app.detectedSkills || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json({
      success: true,
      applications: filtered,
      platforms: APPLICATION_PLATFORMS,
      statuses: APPLICATION_STATUSES,
      jobTypes: JOB_TYPES,
      workModes: WORK_MODES,
      stats: {
        totalApplied: allUserApps.length,
        todayCount,
        thisWeekCount,
        hrCallCount,
        interviewCount,
        platformCounts,
        resumeStats
      }
    });
  } catch (error) {
    console.error("[Apply Kit Controller - getJobApplications]:", error);
    next(error);
  }
};

/**
 * Create a new Job Application log with single raw JD paste
 */
export const createJobApplication = async (req, res, next) => {
  try {
    const {
      companyName,
      roleTitle = "Full Stack Developer",
      location = "",
      jobType = "Full-Time",
      workMode = "Onsite",
      experienceRequired = "",
      appliedDate,
      appliedPlatform = "Career Page (Form)",
      customPlatform = "",
      applicationLinkOrEmail = "",
      status = "applied",
      jobDescriptionRaw = "",
      resumeId = null,
      resumeTitle = "",
      notes = ""
    } = req.body;

    const cleanCompany = String(companyName || "").trim();
    if (!cleanCompany) {
      return res.status(400).json({ success: false, error: "Company name is required." });
    }

    let resolvedResumeId = null;
    let resolvedResumeTitle = String(resumeTitle || "").trim();
    if (resumeId && mongoose.Types.ObjectId.isValid(resumeId)) {
      const ownedResume = await ResumeDoc.findOne({ _id: resumeId, userId: req.user._id }).select("title targetRole").lean();
      if (ownedResume) {
        resolvedResumeId = ownedResume._id;
        resolvedResumeTitle = ownedResume.title || resolvedResumeTitle;
      }
    }

    const parsedDate = appliedDate ? new Date(appliedDate) : new Date();
    const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    const cleanStatus = APPLICATION_STATUSES.includes(status) ? status : "applied";
    const cleanJd = String(jobDescriptionRaw || "").trim();

    const priorMatch = await JobApplication.findOne({
      userId: req.user._id,
      companyName: { $regex: `^${cleanCompany.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
    })
      .sort({ appliedDate: -1 })
      .lean();

    const created = await JobApplication.create({
      userId: req.user._id,
      companyName: cleanCompany,
      roleTitle: String(roleTitle || "Full Stack Developer").trim() || "Full Stack Developer",
      location: String(location || "").trim(),
      jobType: JOB_TYPES.includes(jobType) ? jobType : "Full-Time",
      workMode: WORK_MODES.includes(workMode) ? workMode : "Onsite",
      experienceRequired: String(experienceRequired || "").trim(),
      appliedDate: safeDate,
      appliedPlatform: String(appliedPlatform || "Career Page (Form)").trim(),
      customPlatform: String(customPlatform || "").trim(),
      applicationLinkOrEmail: String(applicationLinkOrEmail || "").trim(),
      status: cleanStatus,
      jobDescriptionRaw: cleanJd,
      detectedSkills: extractSkillsFromJd(cleanJd),
      resumeId: resolvedResumeId,
      resumeTitle: resolvedResumeTitle,
      notes: String(notes || "").trim()
    });

    res.status(201).json({
      success: true,
      message: priorMatch
        ? `Saved! (Note: you also applied to ${priorMatch.companyName} earlier on ${new Date(priorMatch.appliedDate).toLocaleDateString()}.)`
        : `Logged application for ${cleanCompany}!`,
      application: created
    });
  } catch (error) {
    console.error("[Apply Kit Controller - createJobApplication]:", error);
    next(error);
  }
};

/**
 * Update status, notes, or details of an existing Job Application
 */
export const updateJobApplication = async (req, res, next) => {
  try {
    const existing = await JobApplication.findOne({
      _id: req.params.appId,
      userId: req.user._id
    });
    if (!existing) {
      return res.status(404).json({ success: false, error: "Job application not found." });
    }

    const {
      companyName,
      roleTitle,
      location,
      jobType,
      workMode,
      experienceRequired,
      appliedDate,
      appliedPlatform,
      customPlatform,
      applicationLinkOrEmail,
      status,
      jobDescriptionRaw,
      resumeId,
      resumeTitle,
      notes
    } = req.body;

    if (companyName !== undefined && String(companyName).trim()) {
      existing.companyName = String(companyName).trim();
    }
    if (roleTitle !== undefined) existing.roleTitle = String(roleTitle || "").trim() || "Full Stack Developer";
    if (location !== undefined) existing.location = String(location || "").trim();
    if (jobType !== undefined && JOB_TYPES.includes(jobType)) existing.jobType = jobType;
    if (workMode !== undefined && WORK_MODES.includes(workMode)) existing.workMode = workMode;
    if (experienceRequired !== undefined) existing.experienceRequired = String(experienceRequired || "").trim();
    if (appliedDate !== undefined) {
      const parsed = new Date(appliedDate);
      if (!Number.isNaN(parsed.getTime())) existing.appliedDate = parsed;
    }
    if (appliedPlatform !== undefined) existing.appliedPlatform = String(appliedPlatform || "Career Page (Form)").trim();
    if (customPlatform !== undefined) existing.customPlatform = String(customPlatform || "").trim();
    if (applicationLinkOrEmail !== undefined) existing.applicationLinkOrEmail = String(applicationLinkOrEmail || "").trim();
    if (status !== undefined && APPLICATION_STATUSES.includes(status)) existing.status = status;
    if (notes !== undefined) existing.notes = String(notes || "").trim();
    if (resumeId !== undefined) {
      if (!resumeId || !mongoose.Types.ObjectId.isValid(resumeId)) {
        existing.resumeId = null;
        existing.resumeTitle = String(resumeTitle || "").trim();
      } else {
        const ownedResume = await ResumeDoc.findOne({ _id: resumeId, userId: req.user._id }).select("title").lean();
        if (ownedResume) {
          existing.resumeId = ownedResume._id;
          existing.resumeTitle = ownedResume.title;
        }
      }
    } else if (resumeTitle !== undefined) {
      existing.resumeTitle = String(resumeTitle || "").trim();
    }

    if (jobDescriptionRaw !== undefined) {
      const cleanJd = String(jobDescriptionRaw || "").trim();
      existing.jobDescriptionRaw = cleanJd;
      existing.detectedSkills = extractSkillsFromJd(cleanJd);
    }

    await existing.save();

    res.json({
      success: true,
      message: "Application updated!",
      application: existing
    });
  } catch (error) {
    console.error("[Apply Kit Controller - updateJobApplication]:", error);
    next(error);
  }
};

/**
 * Delete a logged Job Application
 */
export const deleteJobApplication = async (req, res, next) => {
  try {
    const deleted = await JobApplication.findOneAndDelete({
      _id: req.params.appId,
      userId: req.user._id
    });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Job application not found." });
    }
    res.json({ success: true, message: "Application deleted.", id: req.params.appId });
  } catch (error) {
    console.error("[Apply Kit Controller - deleteJobApplication]:", error);
    next(error);
  }
};
