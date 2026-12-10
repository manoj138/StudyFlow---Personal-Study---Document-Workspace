import fs from "fs";
import { ResumeDoc } from "../models/ResumeDoc.js";
import { ApplyProfile } from "../models/ApplyProfile.js";
import { SelfIntro } from "../models/SelfIntro.js";
import {
  extractTextFromFile,
  buildStarterResumeFromContext,
  parseResumePdfToStructured,
  tailorResumeToJd,
  auditResumeForShortlist,
  rewriteBulletForImpact,
  buildPlainTextAndPortalKit,
  generateResumeDocxBuffer
} from "../services/resumeBuilderService.js";

const cleanupTempFile = (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.warn("[Resume Builder] Temp cleanup skipped:", err.message);
  }
};

/**
 * Get all saved resumes for current user (auto-creates a Master Resume from Vault/SelfIntro if none exist)
 */
export const listResumes = async (req, res, next) => {
  try {
    let resumes = await ResumeDoc.find({ userId: req.user._id }).sort({ isMaster: -1, updatedAt: -1 });

    if (resumes.length === 0) {
      const [applyProfile, latestIntro] = await Promise.all([
        ApplyProfile.findOne({ userId: req.user._id }),
        SelfIntro.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).select("-rawResumeText")
      ]);
      const starter = buildStarterResumeFromContext({
        user: req.user,
        applyProfile,
        selfIntro: latestIntro
      });
      const created = await ResumeDoc.create({ userId: req.user._id, ...starter });
      resumes = [created];
    }

    res.json({ success: true, resumes });
  } catch (error) {
    console.error("[Resume Builder Controller - listResumes]:", error);
    next(error);
  }
};

/**
 * Import an existing Resume PDF/DOCX/TXT and create a structured editable ResumeDoc
 */
export const importResumeFromFile = async (req, res, next) => {
  const tempPath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "Please upload a PDF, DOCX, or TXT file." });
    }

    const rawText = await extractTextFromFile(tempPath);
    cleanupTempFile(tempPath);

    if (!rawText || rawText.trim().length < 30) {
      return res.status(400).json({
        success: false,
        error: "Could not read text from this file. Please use a text-based PDF or DOCX."
      });
    }

    const applyProfile = await ApplyProfile.findOne({ userId: req.user._id });
    const structured = await parseResumePdfToStructured({
      rawText,
      user: req.user,
      applyProfile
    });

    const customTitle = req.body?.title ? String(req.body.title).trim() : structured.title;
    const created = await ResumeDoc.create({
      userId: req.user._id,
      ...structured,
      title: customTitle
    });

    res.status(201).json({
      success: true,
      message: "Resume imported cleanly into ATS editor!",
      resume: created
    });
  } catch (error) {
    cleanupTempFile(tempPath);
    console.error("[Resume Builder Controller - importResumeFromFile]:", error);
    next(error);
  }
};

/**
 * Clone any existing resume into a new role-specific variant (e.g., "Frontend React" / "Node Backend")
 */
export const cloneResume = async (req, res, next) => {
  try {
    const source = await ResumeDoc.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!source) {
      return res.status(404).json({ success: false, error: "Source resume not found." });
    }

    const { title, targetRole } = req.body;
    const newTitle = String(title || `${source.title} (${targetRole || "Role Copy"})`).trim();

    const { _id, createdAt, updatedAt, __v, ...rest } = source;
    const cloned = await ResumeDoc.create({
      ...rest,
      userId: req.user._id,
      title: newTitle,
      targetRole: targetRole ? String(targetRole).trim() : source.targetRole,
      isMaster: false,
      parentResumeId: source._id,
      basics: {
        ...(source.basics || {}),
        headline: targetRole ? String(targetRole).trim() : source.basics?.headline
      }
    });

    res.status(201).json({
      success: true,
      message: `Cloned "${newTitle}" cleanly! Customize skills & bullets without touching your Master.`,
      resume: cloned
    });
  } catch (error) {
    console.error("[Resume Builder Controller - cloneResume]:", error);
    next(error);
  }
};

/**
 * Update structured resume fields, toggles, reordering, density, or template
 */
export const updateResume = async (req, res, next) => {
  try {
    const allowedFields = [
      "title",
      "targetRole",
      "templateStyle",
      "density",
      "basics",
      "summary",
      "showSummary",
      "sectionOrder",
      "skillGroups",
      "experience",
      "projects",
      "education",
      "certifications"
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await ResumeDoc.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, error: "Resume not found." });
    }

    res.json({ success: true, message: "Saved!", resume: updated });
  } catch (error) {
    console.error("[Resume Builder Controller - updateResume]:", error);
    next(error);
  }
};

/**
 * Compare resume with a Job Description and return keyword match & tailoring suggestions
 */
export const runJdTailor = async (req, res, next) => {
  try {
    const resumeDoc = await ResumeDoc.findOne({ _id: req.params.id, userId: req.user._id });
    if (!resumeDoc) {
      return res.status(404).json({ success: false, error: "Resume not found." });
    }

    const { jobTitle = "Target Role", jobDescription = "" } = req.body;
    const analysis = await tailorResumeToJd({ resumeDoc, jobTitle, jobDescription });

    res.json({ success: true, analysis });
  } catch (error) {
    console.error("[Resume Builder Controller - runJdTailor]:", error);
    next(error);
  }
};

/**
 * Delete a cloned/imported resume (prevents deleting the last remaining resume)
 */
export const deleteResume = async (req, res, next) => {
  try {
    const count = await ResumeDoc.countDocuments({ userId: req.user._id });
    if (count <= 1) {
      return res.status(400).json({
        success: false,
        error: "You must keep at least one resume profile. Clone another version before deleting this one."
      });
    }

    const deleted = await ResumeDoc.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Resume not found." });
    }

    res.json({ success: true, message: "Resume variant deleted." });
  } catch (error) {
    console.error("[Resume Builder Controller - deleteResume]:", error);
    next(error);
  }
};

/**
 * Compute ATS Shortlist Audit, Plain-Text Parse view & All-Platform Portal Copy Kit
 */
export const getResumeShortlistAudit = async (req, res, next) => {
  try {
    const dbDoc = await ResumeDoc.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!dbDoc) {
      return res.status(404).json({ success: false, error: "Resume not found." });
    }

    const activeSnapshot = req.body?.resume && typeof req.body.resume === "object"
      ? { ...dbDoc, ...req.body.resume }
      : dbDoc;

    const audit = auditResumeForShortlist(activeSnapshot);
    const { plainTextResume, atsParseStats, portalKit } = buildPlainTextAndPortalKit(activeSnapshot);

    res.json({
      success: true,
      audit,
      plainTextResume,
      atsParseStats,
      portalKit
    });
  } catch (error) {
    console.error("[Resume Builder Controller - getResumeShortlistAudit]:", error);
    next(error);
  }
};

/**
 * Rewrite a weak or unquantified bullet into strong ATS impact phrasing
 */
export const rewriteResumeBullet = async (req, res, next) => {
  try {
    const dbDoc = await ResumeDoc.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!dbDoc) {
      return res.status(404).json({ success: false, error: "Resume not found." });
    }

    const { bulletText = "", contextTitle = "Project / Role" } = req.body;
    const result = await rewriteBulletForImpact({
      bulletText,
      contextTitle,
      targetRole: dbDoc.targetRole || dbDoc.basics?.headline || "Full Stack MERN Developer"
    });

    res.json({ success: true, ...result });
  } catch (error) {
    console.error("[Resume Builder Controller - rewriteResumeBullet]:", error);
    next(error);
  }
};

/**
 * Export clean single-column OOXML .docx resume for Naukri, Workday, Greenhouse & Lever
 */
export const exportResumeDocx = async (req, res, next) => {
  try {
    const doc = await ResumeDoc.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!doc) {
      return res.status(404).json({ success: false, error: "Resume not found." });
    }

    const buffer = await generateResumeDocxBuffer(doc);
    const safeBase = `${doc.basics?.fullName || "Resume"}_${doc.targetRole || doc.title || "ATS"}`
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "") || "ATS_Resume";

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${safeBase}.docx"`);
    res.send(buffer);
  } catch (error) {
    console.error("[Resume Builder Controller - exportResumeDocx]:", error);
    next(error);
  }
};
