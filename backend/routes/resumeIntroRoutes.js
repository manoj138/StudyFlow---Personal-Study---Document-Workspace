import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  generateFromResume,
  getSavedIntros,
  getIntroById,
  updateIntro,
  runJdMatch,
  exportQuestionsToInterviewHub,
  deleteIntro
} from "../controllers/resumeIntroController.js";

const router = express.Router();

router.use(protect);

router.post("/generate", upload.single("file"), generateFromResume);
router.get("/", getSavedIntros);
router.get("/:id", getIntroById);
router.put("/:id", updateIntro);
router.post("/:id/jd-match", runJdMatch);
router.post("/:id/export-interview", exportQuestionsToInterviewHub);
router.delete("/:id", deleteIntro);

export default router;
