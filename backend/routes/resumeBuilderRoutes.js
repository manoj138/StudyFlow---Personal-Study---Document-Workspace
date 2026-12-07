import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  listResumes,
  importResumeFromFile,
  cloneResume,
  updateResume,
  runJdTailor,
  deleteResume
} from "../controllers/resumeBuilderController.js";

const router = express.Router();

router.use(protect);

router.get("/", listResumes);
router.post("/import-pdf", upload.single("file"), importResumeFromFile);
router.post("/:id/clone", cloneResume);
router.put("/:id", updateResume);
router.post("/:id/tailor-jd", runJdTailor);
router.delete("/:id", deleteResume);

export default router;
