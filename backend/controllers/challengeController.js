import fs from "fs";
import mongoose from "mongoose";
import { ChallengeRoadmap } from "../models/ChallengeRoadmap.js";
import { RoadmapFormatProfile } from "../models/RoadmapFormatProfile.js";
import { Document } from "../models/Document.js";
import { InterviewSet } from "../models/InterviewSet.js";
import {
  ROADMAP_FILE_TYPE_FORMAT_PROMPTS,
  ROADMAP_VALID_FILE_TYPES
} from "../data/roadmapFormatPresets.js";
import {
  extractTextFromFile,
  generateChallengeWithAI,
  get30DayDeveloperRoadmapTemplate
} from "../services/challengeService.js";

/**
 * Create a new Roadmap Challenge from prompt / text
 */
export const createFromPrompt = async (req, res, next) => {
  try {
    const { prompt, durationDays = 30, dailyHours = 4, targetGoal = "" } = req.body;

    if (!prompt || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Please enter a topic or prompt for your study roadmap challenge."
      });
    }

    const userName = req.user?.name || "Manoj";

    const generated = await generateChallengeWithAI({
      prompt: prompt.trim(),
      durationDays: parseInt(durationDays) || 30,
      dailyHours: parseInt(dailyHours) || 4,
      targetGoal: targetGoal ? targetGoal.trim() : "",
      userName
    });

    const roadmap = new ChallengeRoadmap({
      userId: req.user._id,
      title: generated.title || prompt.trim(),
      subtitle: generated.subtitle || "",
      tagline: generated.tagline || "Learn • Build • Deploy – Your Dream Career",
      durationDays: generated.durationDays || parseInt(durationDays) || 30,
      dailyHours: generated.dailyHours || parseInt(dailyHours) || 4,
      sourceType: "prompt",
      badgeText: generated.badgeText || `${durationDays} Days • Focused Study • Real Projects`,
      goalBadge: generated.goalBadge || "Dream Big... and Achieve It!",
      tracks: generated.tracks || [],
      days: generated.days || [],
      dailySchedule: generated.dailySchedule || [],
      proTips: generated.proTips || [],
      recommendedTools: generated.recommendedTools || [],
      goals: generated.goals || [],
      motivationalQuote: generated.motivationalQuote || `Consistency is the Key – You Can Do It, ${userName}! 🚀`
    });

    roadmap.recalculateProgress();
    await roadmap.save();

    res.status(201).json({
      success: true,
      message: `Created ${roadmap.durationDays}-Day Challenge successfully!`,
      roadmap
    });
  } catch (error) {
    console.error("[Challenge Controller - createFromPrompt]:", error);
    next(error);
  }
};

/**
 * Create Roadmap Challenge from uploaded file (.pdf, .md, .txt, .docx)
 */
export const createFromFile = async (req, res, next) => {
  let tempFilePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Please select a file to upload (.pdf, .md, .txt, or .docx)."
      });
    }

    tempFilePath = req.file.path;
    const { durationDays = 30, dailyHours = 4, targetGoal = "", title = "" } = req.body;

    const fileText = await extractTextFromFile(tempFilePath);

    if (!fileText || fileText.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Could not read text content from the uploaded file."
      });
    }

    const userName = req.user?.name || "Manoj";

    const generated = await generateChallengeWithAI({
      prompt: title || req.file.originalname,
      fileText,
      durationDays: parseInt(durationDays) || 30,
      dailyHours: parseInt(dailyHours) || 4,
      targetGoal: targetGoal ? targetGoal.trim() : "",
      userName
    });

    const roadmap = new ChallengeRoadmap({
      userId: req.user._id,
      title: title.trim() || generated.title || req.file.originalname.replace(/\.[^/.]+$/, ""),
      subtitle: generated.subtitle || "",
      tagline: generated.tagline || "Learn • Build • Deploy – Your Dream Career",
      durationDays: generated.durationDays || parseInt(durationDays) || 30,
      dailyHours: generated.dailyHours || parseInt(dailyHours) || 4,
      sourceType: "file",
      sourceFileName: req.file.originalname,
      badgeText: generated.badgeText || `${durationDays} Days • Focused Study • Real Projects`,
      goalBadge: generated.goalBadge || "Dream Big... and Achieve It!",
      tracks: generated.tracks || [],
      days: generated.days || [],
      dailySchedule: generated.dailySchedule || [],
      proTips: generated.proTips || [],
      recommendedTools: generated.recommendedTools || [],
      goals: generated.goals || [],
      motivationalQuote: generated.motivationalQuote || `Consistency is the Key – You Can Do It, ${userName}! 🚀`
    });

    roadmap.recalculateProgress();
    await roadmap.save();

    res.status(201).json({
      success: true,
      message: `Created ${roadmap.durationDays}-Day Challenge from file successfully!`,
      roadmap
    });
  } catch (error) {
    console.error("[Challenge Controller Error - createFromFile]:", error);
    next(error);
  } finally {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupErr) {
        console.warn("File cleanup non-fatal warning:", cleanupErr.message);
      }
    }
  }
};

/**
 * Seed the exact 30-Day Developer Roadmap from the user's uploaded image!
 */
export const seedDemoRoadmap = async (req, res, next) => {
  try {
    const userName = req.user?.name || "Manoj";
    const template = get30DayDeveloperRoadmapTemplate(userName);

    const roadmap = new ChallengeRoadmap({
      userId: req.user._id,
      ...template,
      sourceType: "template"
    });

    roadmap.recalculateProgress();
    await roadmap.save();

    res.status(201).json({
      success: true,
      message: "Loaded the complete 30-Day Developer Roadmap!",
      roadmap
    });
  } catch (error) {
    console.error("[Challenge Controller - seedDemoRoadmap]:", error);
    next(error);
  }
};

/**
 * Get all challenges for current user
 */
export const getChallenges = async (req, res, next) => {
  try {
    const challenges = await ChallengeRoadmap.find({ userId: req.user._id })
      .select("-days.subTasks") // omit large subtask arrays in listing for faster load
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      challenges
    });
  } catch (error) {
    console.error("[Challenge Controller - getChallenges]:", error);
    next(error);
  }
};

/**
 * Get single challenge by ID with all day cards and checklists
 */
export const getChallengeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const challenge = await ChallengeRoadmap.findOne({
      _id: id,
      userId: req.user._id
    });

    if (!challenge) {
      return res.status(404).json({
        success: false,
        error: "Roadmap challenge not found."
      });
    }

    res.json({
      success: true,
      challenge
    });
  } catch (error) {
    console.error("[Challenge Controller - getChallengeById]:", error);
    next(error);
  }
};

/**
 * Toggle individual subtask completed status
 */
export const toggleSubTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { dayNumber, taskId, completed } = req.body;

    const challenge = await ChallengeRoadmap.findOne({
      _id: id,
      userId: req.user._id
    });

    if (!challenge) {
      return res.status(404).json({
        success: false,
        error: "Roadmap challenge not found."
      });
    }

    const day = challenge.days.find((d) => d.dayNumber === parseInt(dayNumber));
    if (!day) {
      return res.status(404).json({
        success: false,
        error: `Day ${dayNumber} not found in this roadmap.`
      });
    }

    const task = day.subTasks.find((t) => t.id === taskId || t._id?.toString() === taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task ${taskId} not found in Day ${dayNumber}.`
      });
    }

    // Toggle status
    task.completed = typeof completed === "boolean" ? completed : !task.completed;
    task.completedAt = task.completed ? new Date() : null;

    // Recalculate progress metrics
    challenge.recalculateProgress();
    await challenge.save();

    res.json({
      success: true,
      message: `Task updated: ${task.completed ? "Done" : "Pending"}`,
      task,
      isDayCompleted: day.isDayCompleted,
      progressPercent: challenge.progressPercent,
      completedTasks: challenge.completedTasks,
      totalTasks: challenge.totalTasks,
      currentStreakDays: challenge.currentStreakDays,
      status: challenge.status
    });
  } catch (error) {
    console.error("[Challenge Controller - toggleSubTask]:", error);
    next(error);
  }
};

/**
 * Add a custom subtask to a specific day in a roadmap
 */
export const addDaySubTask = async (req, res, next) => {
  try {
    const { id, dayNumber } = req.params;
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: "Task text is required." });
    }

    const challenge = await ChallengeRoadmap.findOne({ _id: id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const day = challenge.days.find((d) => d.dayNumber === parseInt(dayNumber, 10));
    if (!day) {
      return res.status(404).json({ success: false, error: `Day ${dayNumber} not found.` });
    }

    day.subTasks.push({ text: text.trim(), completed: false });
    challenge.recalculateProgress();
    await challenge.save();

    res.status(201).json({ success: true, challenge });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a subtask from a specific day in a roadmap
 */
export const deleteDaySubTask = async (req, res, next) => {
  try {
    const { id, dayNumber, taskId } = req.params;
    const challenge = await ChallengeRoadmap.findOne({ _id: id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const day = challenge.days.find((d) => d.dayNumber === parseInt(dayNumber, 10));
    if (!day) {
      return res.status(404).json({ success: false, error: `Day ${dayNumber} not found.` });
    }

    day.subTasks = day.subTasks.filter((t) => t.id !== taskId && t._id?.toString() !== taskId);
    challenge.recalculateProgress();
    await challenge.save();

    res.json({ success: true, challenge });
  } catch (error) {
    next(error);
  }
};

/**
 * Link a Library Document or Interview Set to a specific roadmap day
 */
export const linkDayResource = async (req, res, next) => {
  try {
    const { id, dayNumber } = req.params;
    const { linkedDocId, linkedInterviewSetId } = req.body;

    const challenge = await ChallengeRoadmap.findOne({ _id: id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const day = challenge.days.find((d) => d.dayNumber === parseInt(dayNumber, 10));
    if (!day) {
      return res.status(404).json({ success: false, error: `Day ${dayNumber} not found.` });
    }

    if (linkedDocId !== undefined) {
      if (!linkedDocId) {
        day.linkedDocId = null;
      } else if (!mongoose.Types.ObjectId.isValid(linkedDocId)) {
        return res.status(400).json({ success: false, error: "Invalid linked document ID." });
      } else {
        const ownedDoc = await Document.findOne({ _id: linkedDocId, userId: req.user._id }).select("_id").lean();
        if (!ownedDoc) return res.status(404).json({ success: false, error: "Linked document not found." });
        day.linkedDocId = ownedDoc._id;
      }
    }
    if (linkedInterviewSetId !== undefined) {
      if (!linkedInterviewSetId) {
        day.linkedInterviewSetId = null;
      } else if (!mongoose.Types.ObjectId.isValid(linkedInterviewSetId)) {
        return res.status(400).json({ success: false, error: "Invalid linked interview set ID." });
      } else {
        const ownedSet = await InterviewSet.findOne({ _id: linkedInterviewSetId, userId: req.user._id }).select("_id").lean();
        if (!ownedSet) return res.status(404).json({ success: false, error: "Linked interview set not found." });
        day.linkedInterviewSetId = ownedSet._id;
      }
    }

    await challenge.save();
    res.json({ success: true, challenge });
  } catch (error) {
    next(error);
  }
};

/**
 * Create Roadmap Challenge from an existing Library Document (auto-linking every day to that doc)
 */
export const createFromDocument = async (req, res, next) => {
  try {
    const { documentId, durationDays = 14, dailyHours = 4, targetGoal = "", title = "" } = req.body;
    if (!documentId) {
      return res.status(400).json({ success: false, error: "Please select a document from your Library." });
    }

    const doc = await Document.findOne({ _id: documentId, userId: req.user._id });
    if (!doc) {
      return res.status(404).json({ success: false, error: "Document not found in your Library." });
    }

    const tocSummary = Array.isArray(doc.toc) && doc.toc.length > 0
      ? doc.toc.map((t) => t.title).filter(Boolean).join("\n")
      : "";
    const plainContent = doc.rawSourceText || (doc.extractedText ? doc.extractedText.replace(/<[^>]+>/g, " ") : "");
    const combinedText = [tocSummary ? `Topics:\n${tocSummary}` : "", plainContent].filter(Boolean).join("\n\n");

    if (!combinedText.trim()) {
      return res.status(400).json({ success: false, error: "Selected document has no readable content." });
    }

    const userName = req.user?.name || "Manoj";
    const finalDays = parseInt(durationDays, 10) || 14;
    const finalHours = parseInt(dailyHours, 10) || 4;

    const generated = await generateChallengeWithAI({
      prompt: title.trim() || doc.title,
      fileText: combinedText,
      durationDays: finalDays,
      dailyHours: finalHours,
      targetGoal: targetGoal ? targetGoal.trim() : "",
      userName
    });

    const daysWithLink = (generated.days || []).map((d) => ({
      ...d,
      linkedDocId: doc._id
    }));

    const roadmap = new ChallengeRoadmap({
      userId: req.user._id,
      title: title.trim() || generated.title || `${doc.title} (${finalDays}-Day Plan)`,
      subtitle: generated.subtitle || `Generated from Library: ${doc.title}`,
      tagline: generated.tagline || "Learn • Build • Deploy – Your Dream Career",
      durationDays: generated.durationDays || finalDays,
      dailyHours: generated.dailyHours || finalHours,
      sourceType: "document",
      sourceFileName: doc.title,
      sourceDocumentId: doc._id,
      badgeText: generated.badgeText || `${finalDays} Days • Focused Study • Real Projects`,
      goalBadge: generated.goalBadge || "Dream Big... and Achieve It!",
      tracks: generated.tracks || [],
      days: daysWithLink,
      dailySchedule: generated.dailySchedule || [],
      proTips: generated.proTips || [],
      recommendedTools: generated.recommendedTools || [],
      goals: generated.goals || [],
      motivationalQuote: generated.motivationalQuote || `Consistency is the Key – You Can Do It, ${userName}!`
    });

    roadmap.recalculateProgress();
    await roadmap.save();

    res.status(201).json({
      success: true,
      message: `Created ${roadmap.durationDays}-Day Roadmap from "${doc.title}"!`,
      roadmap
    });
  } catch (error) {
    console.error("[Challenge Controller - createFromDocument]:", error);
    next(error);
  }
};

/**
 * Update Day title, Day learning note, or edit a specific subtask text
 */
export const updateDayDetails = async (req, res, next) => {
  try {
    const { id, dayNumber } = req.params;
    const { title, dayNote, taskId, taskText } = req.body;

    const challenge = await ChallengeRoadmap.findOne({ _id: id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const day = challenge.days.find((d) => d.dayNumber === parseInt(dayNumber, 10));
    if (!day) {
      return res.status(404).json({ success: false, error: `Day ${dayNumber} not found.` });
    }

    if (typeof title === "string" && title.trim()) day.title = title.trim();
    if (typeof dayNote === "string") day.dayNote = dayNote.trim();

    if (taskId && typeof taskText === "string" && taskText.trim()) {
      const task = day.subTasks.find((t) => t.id === taskId || t._id?.toString() === taskId);
      if (task) task.text = taskText.trim();
    }

    await challenge.save();
    res.json({ success: true, challenge });
  } catch (error) {
    next(error);
  }
};

/**
 * Append a new Day card to an existing roadmap
 */
export const addRoadmapDay = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, phase, firstTask } = req.body;

    const challenge = await ChallengeRoadmap.findOne({ _id: id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const maxDayNum = challenge.days.reduce((m, d) => Math.max(m, d.dayNumber || 0), 0);
    const nextDayNum = maxDayNum + 1;
    const fallbackTrack = challenge.tracks?.[0];

    challenge.days.push({
      dayNumber: nextDayNum,
      title: (title || `Day ${nextDayNum} – Custom Study`).trim(),
      phase: (phase || fallbackTrack?.name || "General").trim(),
      phaseColor: fallbackTrack?.color || "#3B82F6",
      subTasks: firstTask && firstTask.trim() ? [{ text: firstTask.trim(), completed: false }] : []
    });
    challenge.durationDays = Math.max(challenge.durationDays || 0, challenge.days.length);
    challenge.recalculateProgress();
    await challenge.save();

    res.status(201).json({ success: true, challenge });
  } catch (error) {
    next(error);
  }
};

/**
 * Carry forward unfinished tasks from a specific day into the next day (creates buffer day if at end)
 */
export const carryForwardDayTasks = async (req, res, next) => {
  try {
    const { id, dayNumber } = req.params;
    const targetDayNum = parseInt(dayNumber, 10);

    const challenge = await ChallengeRoadmap.findOne({ _id: id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const sourceIdx = challenge.days.findIndex((d) => d.dayNumber === targetDayNum);
    if (sourceIdx === -1) {
      return res.status(404).json({ success: false, error: `Day ${dayNumber} not found.` });
    }

    const sourceDay = challenge.days[sourceIdx];
    const pendingTasks = sourceDay.subTasks.filter((t) => !t.completed);
    if (pendingTasks.length === 0) {
      return res.status(400).json({ success: false, error: "No pending tasks to carry forward on this day." });
    }

    // Keep only completed tasks on sourceDay
    sourceDay.subTasks = sourceDay.subTasks.filter((t) => t.completed);

    let nextDay = challenge.days[sourceIdx + 1];
    if (!nextDay) {
      const newDayNum = targetDayNum + 1;
      challenge.days.push({
        dayNumber: newDayNum,
        title: "Catch-Up & Buffer Day",
        phase: sourceDay.phase || "General",
        phaseColor: sourceDay.phaseColor || "#3B82F6",
        subTasks: []
      });
      nextDay = challenge.days[challenge.days.length - 1];
      challenge.durationDays = Math.max(challenge.durationDays || 0, challenge.days.length);
    }

    for (const t of pendingTasks) {
      nextDay.subTasks.push({ text: t.text, completed: false });
    }

    challenge.recalculateProgress();
    await challenge.save();

    res.json({
      success: true,
      message: `Carried forward ${pendingTasks.length} pending task(s) to Day ${nextDay.dayNumber}.`,
      challenge
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Archive or unarchive a roadmap challenge
 */
export const toggleArchiveChallenge = async (req, res, next) => {
  try {
    const challenge = await ChallengeRoadmap.findOne({ _id: req.params.id, userId: req.user._id });
    if (!challenge) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    if (challenge.status === "archived") {
      challenge.status = challenge.progressPercent === 100 ? "completed" : "active";
    } else {
      challenge.status = "archived";
    }

    await challenge.save();
    res.json({
      success: true,
      message: challenge.status === "archived" ? "Roadmap archived." : "Roadmap restored to active.",
      challenge
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Clone an existing roadmap with all tasks reset to pending
 */
export const cloneChallenge = async (req, res, next) => {
  try {
    const source = await ChallengeRoadmap.findOne({ _id: req.params.id, userId: req.user._id });
    if (!source) {
      return res.status(404).json({ success: false, error: "Roadmap challenge not found." });
    }

    const clonedDays = (source.days || []).map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      phase: d.phase,
      phaseColor: d.phaseColor,
      dayNote: "",
      linkedDocId: d.linkedDocId || null,
      linkedInterviewSetId: d.linkedInterviewSetId || null,
      isDayCompleted: false,
      subTasks: (d.subTasks || []).map((t) => ({
        text: t.text,
        completed: false,
        completedAt: null
      }))
    }));

    const cloned = new ChallengeRoadmap({
      userId: req.user._id,
      title: `${source.title} (Copy)`,
      subtitle: source.subtitle,
      tagline: source.tagline,
      durationDays: source.durationDays,
      dailyHours: source.dailyHours,
      sourceType: source.sourceType,
      sourceFileName: source.sourceFileName,
      sourceDocumentId: source.sourceDocumentId || null,
      badgeText: source.badgeText,
      goalBadge: source.goalBadge,
      tracks: source.tracks,
      days: clonedDays,
      dailySchedule: source.dailySchedule,
      proTips: source.proTips,
      recommendedTools: source.recommendedTools,
      goals: source.goals,
      motivationalQuote: source.motivationalQuote,
      status: "active"
    });

    cloned.recalculateProgress();
    await cloned.save();

    res.status(201).json({
      success: true,
      message: `Cloned "${source.title}"!`,
      roadmap: cloned
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete challenge
 */
export const deleteChallenge = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await ChallengeRoadmap.findOneAndDelete({
      _id: id,
      userId: req.user._id
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        error: "Roadmap challenge not found."
      });
    }

    res.json({
      success: true,
      message: "Challenge deleted successfully."
    });
  } catch (error) {
    console.error("[Challenge Controller - deleteChallenge]:", error);
    next(error);
  }
};

const buildRoadmapFormatPromptResponse = (profileDoc) => {
  const result = {};
  for (const ft of ROADMAP_VALID_FILE_TYPES) {
    const def = ROADMAP_FILE_TYPE_FORMAT_PROMPTS[ft];
    const saved = profileDoc?.prompts?.[ft];
    const hasCustom = Boolean(saved?.promptText && saved.promptText.trim());
    result[ft] = {
      fileType: ft,
      label: def.label,
      extension: def.extension,
      parserRules: def.parserRules,
      defaultPrompt: def.defaultPrompt,
      promptText: hasCustom ? saved.promptText : def.defaultPrompt,
      isCustomized: hasCustom,
      updatedAt: saved?.updatedAt || null
    };
  }
  return result;
};

/**
 * Get user's per-file-type (.md, .txt, .docx, .pdf) Roadmap format prompts
 */
export const getRoadmapFormatPrompts = async (req, res, next) => {
  try {
    const profile = await RoadmapFormatProfile.findOne({ userId: req.user._id });
    res.json({
      success: true,
      prompts: buildRoadmapFormatPromptResponse(profile)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Save custom Roadmap format prompt for a specific file type (md | txt | docx | pdf)
 */
export const updateRoadmapFormatPrompt = async (req, res, next) => {
  try {
    const ft = String(req.params.fileType || "").toLowerCase();
    if (!ROADMAP_VALID_FILE_TYPES.includes(ft)) {
      return res.status(400).json({ success: false, error: "Invalid file type. Use md, txt, docx, or pdf." });
    }
    const { promptText } = req.body;
    if (!promptText || !String(promptText).trim()) {
      return res.status(400).json({ success: false, error: "Prompt text cannot be empty." });
    }

    const profile = await RoadmapFormatProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $setOnInsert: { userId: req.user._id } },
      { new: true, upsert: true }
    );

    profile.prompts[ft] = {
      promptText: String(promptText).trim(),
      updatedAt: new Date()
    };
    profile.markModified(`prompts.${ft}`);
    await profile.save();

    res.json({
      success: true,
      message: `Saved custom Roadmap ${ROADMAP_FILE_TYPE_FORMAT_PROMPTS[ft].extension.toUpperCase()} prompt!`,
      prompts: buildRoadmapFormatPromptResponse(profile)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset a specific Roadmap file type's format prompt back to StudyFlow default
 */
export const resetRoadmapFormatPrompt = async (req, res, next) => {
  try {
    const ft = String(req.params.fileType || "").toLowerCase();
    if (!ROADMAP_VALID_FILE_TYPES.includes(ft)) {
      return res.status(400).json({ success: false, error: "Invalid file type. Use md, txt, docx, or pdf." });
    }

    const profile = await RoadmapFormatProfile.findOne({ userId: req.user._id });
    if (profile) {
      profile.prompts[ft] = { promptText: "", updatedAt: null };
      profile.markModified(`prompts.${ft}`);
      await profile.save();
    }

    res.json({
      success: true,
      message: `Reset Roadmap ${ROADMAP_FILE_TYPE_FORMAT_PROMPTS[ft].extension.toUpperCase()} prompt to default.`,
      prompts: buildRoadmapFormatPromptResponse(profile)
    });
  } catch (error) {
    next(error);
  }
};
