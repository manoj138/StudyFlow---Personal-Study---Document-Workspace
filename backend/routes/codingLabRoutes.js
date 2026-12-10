import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  getOverview,
  getFormatPrompt,
  createStack,
  removeStack,
  importMarkdown,
  seedStarterPack,
  getDrill,
  revealDrillSolution,
  submitDrill,
  createVibeDrill,
  deleteCustomDrill
} from "../controllers/codingLabController.js";

const router = express.Router();

router.use(protect);

router.get("/overview", getOverview);
router.get("/format-prompt", getFormatPrompt);
router.post("/stacks", createStack);
router.delete("/stacks/:stackId", removeStack);
router.post("/import-markdown", upload.single("file"), importMarkdown);
router.post("/seed-starter", seedStarterPack);
router.get("/drills/:id", getDrill);
router.post("/drills/:id/reveal", revealDrillSolution);
router.post("/drills/:id/submit", submitDrill);
router.post("/vibe-convert", createVibeDrill);
router.delete("/custom/:id", deleteCustomDrill);

export default router;
