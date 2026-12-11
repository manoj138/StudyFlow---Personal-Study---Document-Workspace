import fs from "fs";
import mongoose from "mongoose";
import { CustomCodingDrill } from "../models/CustomCodingDrill.js";
import { CodingDrillProgress } from "../models/CodingDrillProgress.js";
import { CODING_LAB_FORMAT_PROMPT, CODING_LAB_PARSER_RULES } from "../data/codingLabFormatPrompt.js";
import {
  getCodingLabOverview,
  getDrillForUser,
  recordDrillSubmission,
  convertVibeCodeToDrill,
  createCodingStack,
  deleteCodingStack,
  importMarkdownDrills,
  seedStarterCodingPack
} from "../services/codingLabService.js";

// @desc    Get Coding Lab overview, Stack Rustiness Radar, Daily Sprint, and paginated drills
// @route   GET /api/coding-lab/overview
// @access  Private
export const getOverview = async (req, res, next) => {
  try {
    const { stackId, mode, filter, search, page, limit } = req.query;
    const data = await getCodingLabOverview(req.user._id, {
      stackId,
      mode,
      filter,
      search,
      page,
      limit
    });
    res.json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Coding Lab .md bulk authoring prompt & parser rules
// @route   GET /api/coding-lab/format-prompt
// @access  Private
export const getFormatPrompt = async (req, res) => {
  res.json({
    success: true,
    formatPrompt: CODING_LAB_FORMAT_PROMPT,
    parserRules: CODING_LAB_PARSER_RULES
  });
};

// @desc    Create a new Custom Stack
// @route   POST /api/coding-lab/stacks
// @access  Private
export const createStack = async (req, res, next) => {
  try {
    const { name, language = "javascript", color = "#6366F1", description = "" } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, error: "Stack name is required." });
    }
    const stack = await createCodingStack(req.user._id, { name, language, color, description });
    res.status(201).json({
      success: true,
      message: `Stack "${stack.name}" created!`,
      stack
    });
  } catch (error) {
    if (error?.message?.includes("already exists")) {
      return res.status(400).json({ success: false, error: error.message });
    }
    next(error);
  }
};

// @desc    Delete a Custom Stack and its imported drills
// @route   DELETE /api/coding-lab/stacks/:stackId
// @access  Private
export const removeStack = async (req, res, next) => {
  try {
    const deleted = await deleteCodingStack(req.user._id, req.params.stackId);
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Custom stack not found." });
    }
    res.json({ success: true, message: `Deleted stack "${deleted.name}" and its tasks.` });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk import 400-500+ coding tasks from an uploaded .md file or pasted Markdown text
// @route   POST /api/coding-lab/import-markdown
// @access  Private
export const importMarkdown = async (req, res, next) => {
  try {
    const {
      stackId = "",
      newStackName = "",
      newStackLanguage = "javascript",
      mdText = "",
      defaultMode = "write_scratch"
    } = req.body;
    if (!stackId && !String(newStackName || "").trim()) {
      return res.status(400).json({ success: false, error: "Please select a Stack or enter a new Stack name." });
    }

    let rawMarkdown = String(mdText || "");
    if (req.file && fs.existsSync(req.file.path)) {
      if (!/\.(md|markdown|txt)$/i.test(req.file.originalname || "")) {
        return res.status(400).json({
          success: false,
          error: "Please upload a .md or .txt file (PDF/DOCX files are not valid Markdown task files)."
        });
      }
      rawMarkdown = fs.readFileSync(req.file.path, "utf-8");
    }

    if (!rawMarkdown || rawMarkdown.trim().length < 20) {
      return res.status(400).json({
        success: false,
        error: "Please upload a .md file or paste Markdown tasks."
      });
    }

    const result = await importMarkdownDrills(req.user._id, {
      stackId,
      newStackName,
      newStackLanguage,
      mdText: rawMarkdown,
      defaultMode
    });

    res.status(201).json({
      success: true,
      message: `Imported ${result.importedCount} tasks into "${result.stack.name}"!`,
      ...result
    });
  } catch (error) {
    if (error?.message?.includes("Could not detect") || error?.message?.includes("Stack") || error?.message?.includes("already exists")) {
      return res.status(400).json({ success: false, error: error.message });
    }
    next(error);
  } finally {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {
        // ignore temp cleanup errors
      }
    }
  }
};

// @desc    Optional: seed starter 5 MERN stacks & 15 sample drills into user's workspace
// @route   POST /api/coding-lab/seed-starter
// @access  Private
export const seedStarterPack = async (req, res, next) => {
  try {
    const result = await seedStarterCodingPack(req.user._id);
    res.status(201).json({
      success: true,
      message:
        result.createdDrills > 0
          ? `Loaded ${result.createdDrills} starter MERN drills across ${result.createdStacks} stacks!`
          : "Starter MERN drills are already in your Coding Lab.",
      ...result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single Coding Lab drill (without referenceSolution)
// @route   GET /api/coding-lab/drills/:id
// @access  Private
export const getDrill = async (req, res, next) => {
  try {
    const drill = await getDrillForUser(req.user._id, req.params.id, { includeSolution: false });
    if (!drill) {
      return res.status(404).json({ success: false, error: "Coding drill not found" });
    }
    res.json({ success: true, drill });
  } catch (error) {
    next(error);
  }
};

// @desc    Reveal reference solution for a drill after user attempt
// @route   POST /api/coding-lab/drills/:id/reveal
// @access  Private
export const revealDrillSolution = async (req, res, next) => {
  try {
    const drill = await getDrillForUser(req.user._id, req.params.id, { includeSolution: true });
    if (!drill) {
      return res.status(404).json({ success: false, error: "Coding drill not found" });
    }
    res.json({ success: true, referenceSolution: drill.referenceSolution });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit drill run/solution and update SM-2 retention schedule
// @route   POST /api/coding-lab/drills/:id/submit
// @access  Private
export const submitDrill = async (req, res, next) => {
  try {
    const {
      code = "",
      passed = false,
      durationSeconds = 0,
      pasteBlockedCount = 0,
      hintsUsedCount = 0,
      usedSolution = false
    } = req.body;

    const progress = await recordDrillSubmission(req.user._id, req.params.id, {
      code,
      passed: Boolean(passed),
      durationSeconds,
      pasteBlockedCount,
      hintsUsedCount,
      usedSolution: Boolean(usedSolution)
    });

    if (!progress) {
      return res.status(404).json({ success: false, error: "Coding drill not found" });
    }

    res.json({
      success: true,
      message: passed
        ? `Passed! Next review scheduled in ${progress.intervalDays} day(s).`
        : "Attempt saved. Keep refining without AI!",
      progress
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Convert pasted AI/vibe-coded snippet into a practice drill inside chosen stack
// @route   POST /api/coding-lab/vibe-convert
// @access  Private
export const createVibeDrill = async (req, res, next) => {
  try {
    const { code, title = "", stackId = "javascript", track, mode = "fill_logic" } = req.body;
    if (!code || String(code).trim().length < 20) {
      return res.status(400).json({
        success: false,
        error: "Please paste at least 20 characters of code to convert into a drill."
      });
    }

    const drill = await convertVibeCodeToDrill(req.user._id, {
      code,
      title,
      stackId: stackId || track || "javascript",
      mode
    });
    res.status(201).json({
      success: true,
      message: "Converted code into a manual practice drill!",
      drill
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user-created custom drill
// @route   DELETE /api/coding-lab/custom/:id
// @access  Private
export const deleteCustomDrill = async (req, res, next) => {
  try {
    const rawId = String(req.params.id || "").replace(/^custom_/, "");
    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      return res.status(400).json({ success: false, error: "Invalid custom drill ID" });
    }

    const deleted = await CustomCodingDrill.findOneAndDelete({
      _id: rawId,
      userId: req.user._id
    });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Custom drill not found" });
    }

    await CodingDrillProgress.deleteMany({
      userId: req.user._id,
      drillId: `custom_${rawId}`
    });

    res.json({ success: true, data: { id: `custom_${rawId}` } });
  } catch (error) {
    next(error);
  }
};
