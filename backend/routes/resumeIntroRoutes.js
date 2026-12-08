import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  generateFromResume,
  generateFromResumeDoc,
  getSavedIntros,
  getIntroById,
  updateIntro,
  runJdMatch,
  logPracticeAttempt,
  exportQuestionsToInterviewHub,
  deleteIntro
} from "../controllers/resumeIntroController.js";

const router = express.Router();

router.use(protect);

router.post("/generate", upload.single("file"), generateFromResume);
router.post("/generate-from-resume-doc", generateFromResumeDoc);
router.get("/", getSavedIntros);
router.get("/:id", getIntroById);
router.put("/:id", updateIntro);
router.post("/:id/jd-match", runJdMatch);
router.post("/:id/practice", logPracticeAttempt);
router.post("/:id/export-interview", exportQuestionsToInterviewHub);
router.delete("/:id", deleteIntro);

export default router;
