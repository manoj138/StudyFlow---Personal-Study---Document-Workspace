import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  createFromPrompt,
  createFromFile,
  createFromDocument,
  seedDemoRoadmap,
  getChallenges,
  getChallengeById,
  toggleSubTask,
  addDaySubTask,
  deleteDaySubTask,
  updateDayDetails,
  addRoadmapDay,
  carryForwardDayTasks,
  linkDayResource,
  toggleArchiveChallenge,
  cloneChallenge,
  deleteChallenge,
  getRoadmapFormatPrompts,
  updateRoadmapFormatPrompt,
  resetRoadmapFormatPrompt
} from "../controllers/challengeController.js";

const router = express.Router();

// Require authentication for all challenge routes
router.use(protect);

// Creation Endpoints
router.post("/create-prompt", createFromPrompt);
router.post("/create-file", upload.single("file"), createFromFile);
router.post("/create-document", createFromDocument);
router.post("/seed-demo", seedDemoRoadmap);

// Format Prompts Endpoints (registered BEFORE /:id to prevent route collision)
router.get("/format-prompts", getRoadmapFormatPrompts);
router.put("/format-prompts/:fileType", updateRoadmapFormatPrompt);
router.post("/format-prompts/:fileType/reset", resetRoadmapFormatPrompt);

// Management Endpoints
router.get("/", getChallenges);
router.get("/:id", getChallengeById);
router.patch("/:id/task-toggle", toggleSubTask);
router.post("/:id/days", addRoadmapDay);
router.patch("/:id/days/:dayNumber", updateDayDetails);
router.post("/:id/days/:dayNumber/tasks", addDaySubTask);
router.delete("/:id/days/:dayNumber/tasks/:taskId", deleteDaySubTask);
router.post("/:id/days/:dayNumber/carry-forward", carryForwardDayTasks);
router.patch("/:id/days/:dayNumber/link", linkDayResource);
router.patch("/:id/archive", toggleArchiveChallenge);
router.post("/:id/clone", cloneChallenge);
router.delete("/:id", deleteChallenge);

export default router;
