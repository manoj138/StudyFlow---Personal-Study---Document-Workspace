import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  listResumes,
  importResumeFromFile,
  cloneResume,
  updateResume,
  runJdTailor,
  deleteResume,
  getResumeShortlistAudit,
  rewriteResumeBullet,
  exportResumeDocx
} from "../controllers/resumeBuilderController.js";

const router = express.Router();

router.use(protect);

router.get("/", listResumes);
router.post("/import-pdf", upload.single("file"), importResumeFromFile);
router.post("/:id/clone", cloneResume);
router.put("/:id", updateResume);
router.post("/:id/tailor-jd", runJdTailor);
router.post("/:id/audit", getResumeShortlistAudit);
router.post("/:id/rewrite-bullet", rewriteResumeBullet);
router.get("/:id/export-docx", exportResumeDocx);
router.delete("/:id", deleteResume);

export default router;
