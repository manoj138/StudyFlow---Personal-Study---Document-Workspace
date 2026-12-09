import { WarRoomBriefing } from "../models/WarRoomBriefing.js";
import { buildWarRoomBriefing } from "../services/warRoomService.js";

/**
 * Generate & save a new Pre-Interview Emergency War-Room Briefing
 */
export const createBriefing = async (req, res, next) => {
  try {
    const {
      companyName,
      targetRole = "Software Developer",
      minutesAvailable = 30,
      jobDescription = "",
      selfIntroId = ""
    } = req.body;

    if (!companyName || !String(companyName).trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter the Company Name for your War-Room briefing."
      });
    }

    const built = await buildWarRoomBriefing({
      userId: req.user._id,
      companyName: String(companyName).trim(),
      targetRole: String(targetRole || "Software Developer").trim(),
      minutesAvailable: Number(minutesAvailable) || 30,
      jobDescription: String(jobDescription || ""),
      selfIntroId: selfIntroId || "",
      userName: req.user?.name || "Manoj"
    });

    const briefing = await WarRoomBriefing.create({
      userId: req.user._id,
      ...built
    });

    res.status(201).json({
      success: true,
      briefing
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List all saved War-Room briefings for current user
 */
export const listBriefings = async (req, res, next) => {
  try {
    const briefings = await WarRoomBriefing.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({
      success: true,
      briefings
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single War-Room briefing
 */
export const getBriefingById = async (req, res, next) => {
  try {
    const briefing = await WarRoomBriefing.findOne({
      _id: req.params.id,
      userId: req.user._id
    });
    if (!briefing) {
      return res.status(404).json({ success: false, error: "War-Room briefing not found." });
    }
    res.json({ success: true, briefing });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle reviewed/done status on weakQuestions, trapQuestions, or checklist
 */
export const toggleBriefingItem = async (req, res, next) => {
  try {
    const { section, itemId } = req.body;
    const briefing = await WarRoomBriefing.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!briefing) {
      return res.status(404).json({ success: false, error: "War-Room briefing not found." });
    }

    if (section === "weakQuestions") {
      const item = briefing.weakQuestions.id(itemId);
      if (item) item.reviewed = !item.reviewed;
    } else if (section === "trapQuestions") {
      const item = briefing.trapQuestions.id(itemId);
      if (item) item.reviewed = !item.reviewed;
    } else if (section === "checklist") {
      const item = briefing.checklist.id(itemId);
      if (item) item.done = !item.done;
    } else {
      return res.status(400).json({ success: false, error: "Invalid section." });
    }

    await briefing.save();
    res.json({ success: true, briefing });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete saved War-Room briefing
 */
export const deleteBriefing = async (req, res, next) => {
  try {
    const deleted = await WarRoomBriefing.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "War-Room briefing not found." });
    }
    res.json({ success: true, message: "Briefing deleted." });
  } catch (error) {
    next(error);
  }
};
