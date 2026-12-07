import { ApplyProfile } from "../models/ApplyProfile.js";
import { SelfIntro } from "../models/SelfIntro.js";
import {
  buildCandidateContext,
  getPersonalizedCallScripts,
  generateApplicationMaterial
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
  const created = await ApplyProfile.create({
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
  });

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
        applyProfile.vault[key] = String(vault[key]).trim();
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

    if (type === "form_answer" && !String(formQuestion || "").trim()) {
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
