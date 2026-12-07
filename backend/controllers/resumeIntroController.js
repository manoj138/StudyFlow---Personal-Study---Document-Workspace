import fs from "fs";
import { SelfIntro } from "../models/SelfIntro.js";
import { InterviewSet } from "../models/InterviewSet.js";
import {
  extractTextFromFile,
  generateResumeCareerPack,
  matchResumeWithJobDescription
} from "../services/resumeIntroService.js";

const cleanupTempFile = (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.warn("[Resume Intro] Temp file cleanup skipped:", err.message);
  }
};

/**
 * Upload Resume PDF/DOCX/TXT and generate Easy & Professional Self-Intro Career Kit
 */
export const generateFromResume = async (req, res, next) => {
  const tempFilePath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Please upload your Resume (.pdf or .docx)."
      });
    }

    const { title = "", targetRole = "Full Stack Developer", experienceLevel = "junior" } = req.body;
    const rawText = await extractTextFromFile(tempFilePath);
    cleanupTempFile(tempFilePath);

    if (!rawText || rawText.trim().length < 25) {
      return res.status(400).json({
        success: false,
        error: "Could not read readable text from this PDF. Please upload a text-based Resume PDF or DOCX."
      });
    }

    const validLevel = ["fresher", "junior", "experienced"].includes(experienceLevel)
      ? experienceLevel
      : "junior";

    const pack = await generateResumeCareerPack({
      rawText,
      targetRole: targetRole.trim() || "Full Stack Developer",
      experienceLevel: validLevel,
      userName: req.user?.name || "Candidate"
    });

    const baseName = req.file.originalname.replace(/\.[^/.]+$/, "");
    const finalTitle = title.trim() || `${pack.extractedProfile?.name || baseName} – ${targetRole.trim() || "Intro"}`;

    const selfIntro = await SelfIntro.create({
      userId: req.user._id,
      title: finalTitle,
      targetRole: targetRole.trim() || "Full Stack Developer",
      experienceLevel: validLevel,
      resumeFileName: req.file.originalname,
      rawResumeText: rawText.slice(0, 30000),
      ...pack
    });

    res.status(201).json({
      success: true,
      message: "Generated your easy & professional Self-Introduction kit from Resume!",
      selfIntro
    });
  } catch (error) {
    cleanupTempFile(tempFilePath);
    console.error("[Resume Intro Controller - generateFromResume]:", error);
    next(error);
  }
};

/**
 * Get all saved Resume Self-Intro kits for the authenticated user
 */
export const getSavedIntros = async (req, res, next) => {
  try {
    const intros = await SelfIntro.find({ userId: req.user._id })
      .select("-rawResumeText")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: intros.length,
      intros
    });
  } catch (error) {
    console.error("[Resume Intro Controller - getSavedIntros]:", error);
    next(error);
  }
};

/**
 * Get single Resume Self-Intro kit by ID
 */
export const getIntroById = async (req, res, next) => {
  try {
    const selfIntro = await SelfIntro.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).select("-rawResumeText");

    if (!selfIntro) {
      return res.status(404).json({
        success: false,
        error: "Self-Introduction profile not found."
      });
    }

    res.json({
      success: true,
      selfIntro
    });
  } catch (error) {
    console.error("[Resume Intro Controller - getIntroById]:", error);
    next(error);
  }
};

/**
 * Update edited scripts, title, or outreach templates
 */
export const updateIntro = async (req, res, next) => {
  try {
    const selfIntro = await SelfIntro.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!selfIntro) {
      return res.status(404).json({
        success: false,
        error: "Self-Introduction profile not found."
      });
    }

    const { title, targetRole, scripts, outreach } = req.body;
    if (title !== undefined) selfIntro.title = String(title).trim() || selfIntro.title;
    if (targetRole !== undefined) selfIntro.targetRole = String(targetRole).trim() || selfIntro.targetRole;
    if (scripts && typeof scripts === "object") {
      selfIntro.scripts = { ...selfIntro.scripts.toObject(), ...scripts };
    }
    if (outreach && typeof outreach === "object") {
      selfIntro.outreach = { ...selfIntro.outreach.toObject(), ...outreach };
    }

    await selfIntro.save();

    const cleanDoc = selfIntro.toObject();
    delete cleanDoc.rawResumeText;

    res.json({
      success: true,
      message: "Updated & saved your script changes.",
      selfIntro: cleanDoc
    });
  } catch (error) {
    console.error("[Resume Intro Controller - updateIntro]:", error);
    next(error);
  }
};

/**
 * Match saved resume against a pasted Job Description (JD) and generate a tailored intro
 */
export const runJdMatch = async (req, res, next) => {
  try {
    const { jobTitle = "Target Role", jobDescription = "" } = req.body;
    if (!jobDescription || jobDescription.trim().length < 20) {
      return res.status(400).json({
        success: false,
        error: "Please paste a Job Description (at least 20 characters)."
      });
    }

    const selfIntro = await SelfIntro.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!selfIntro) {
      return res.status(404).json({
        success: false,
        error: "Self-Introduction profile not found."
      });
    }

    const matchResult = await matchResumeWithJobDescription({
      rawResumeText: selfIntro.rawResumeText,
      extractedProfile: selfIntro.extractedProfile,
      jobTitle: jobTitle.trim() || selfIntro.targetRole,
      jobDescription: jobDescription.trim()
    });

    selfIntro.jdMatches.unshift(matchResult);
    if (selfIntro.jdMatches.length > 10) {
      selfIntro.jdMatches = selfIntro.jdMatches.slice(0, 10);
    }
    await selfIntro.save();

    res.json({
      success: true,
      message: "JD matched successfully! Tailored Self-Intro ready.",
      jdMatch: selfIntro.jdMatches[0],
      jdMatches: selfIntro.jdMatches
    });
  } catch (error) {
    console.error("[Resume Intro Controller - runJdMatch]:", error);
    next(error);
  }
};

/**
 * Export Resume Cross-Questions & HR Questions directly into Interview Hub as a practice set
 */
export const exportQuestionsToInterviewHub = async (req, res, next) => {
  try {
    const selfIntro = await SelfIntro.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!selfIntro) {
      return res.status(404).json({
        success: false,
        error: "Self-Introduction profile not found."
      });
    }

    // If already exported, verify it still exists and return it
    if (selfIntro.exportedInterviewSetId) {
      const existing = await InterviewSet.findOne({
        _id: selfIntro.exportedInterviewSetId,
        userId: req.user._id
      });
      if (existing) {
        return res.json({
          success: true,
          message: "Opening your Resume Interview Practice Set!",
          interviewSetId: existing._id
        });
      }
    }

    const combinedQuestions = [
      ...(selfIntro.crossQuestions || []),
      ...(selfIntro.hrQuestions || [])
    ].map((q) => ({
      question: q.question,
      answer: q.answer,
      marathiExplanation: q.marathiExplanation || "",
      keywords: q.keywords || [],
      difficulty: q.difficulty || "medium",
      category: q.category || "Resume",
      track: "resume_prep"
    }));

    if (combinedQuestions.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No questions available to export."
      });
    }

    const interviewSet = await InterviewSet.create({
      userId: req.user._id,
      title: `Resume Prep: ${selfIntro.extractedProfile?.name || selfIntro.title}`,
      topic: selfIntro.targetRole || "Resume Prep",
      sourceType: "file",
      questions: combinedQuestions
    });

    selfIntro.exportedInterviewSetId = interviewSet._id;
    await selfIntro.save();

    res.status(201).json({
      success: true,
      message: `Saved ${combinedQuestions.length} Resume & HR questions to Interview Hub!`,
      interviewSetId: interviewSet._id
    });
  } catch (error) {
    console.error("[Resume Intro Controller - exportQuestionsToInterviewHub]:", error);
    next(error);
  }
};

/**
 * Delete a saved Resume Self-Intro profile
 */
export const deleteIntro = async (req, res, next) => {
  try {
    const deleted = await SelfIntro.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Self-Introduction profile not found."
      });
    }

    res.json({
      success: true,
      message: "Deleted Resume Self-Intro profile."
    });
  } catch (error) {
    console.error("[Resume Intro Controller - deleteIntro]:", error);
    next(error);
  }
};
