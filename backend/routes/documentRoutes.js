import express from "express";
import {
  uploadDocument,
  importYouTubeDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
  getFormatPresets,
  getFormatPrompts,
  updateFormatPrompt,
  resetFormatPrompt,
  reformatDocument,
  generateStudyPack,
  toggleYouTubeChapter,
  regenerateYouTubeNotes
} from "../controllers/documentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/format-presets", getFormatPresets);
router.get("/format-prompts", getFormatPrompts);
router.put("/format-prompts/:fileType", updateFormatPrompt);
router.post("/format-prompts/:fileType/reset", resetFormatPrompt);
router.post("/upload", upload.single("file"), uploadDocument);
router.post("/import-youtube", importYouTubeDocument);
router.get("/", getDocuments);
router.get("/:id", getDocumentById);
router.post("/:id/reformat", reformatDocument);
router.post("/:id/study-pack", generateStudyPack);
router.patch("/:id/chapters/:chapterIndex/toggle", toggleYouTubeChapter);
router.post("/:id/youtube-regenerate", regenerateYouTubeNotes);
router.delete("/:id", deleteDocument);

export default router;
