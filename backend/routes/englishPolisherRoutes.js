import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getDailyContext,
  polishSentence,
  markPracticed,
  deletePolishedSentence
} from "../controllers/englishPolisherController.js";

const router = express.Router();

router.use(protect);

router.get("/daily", getDailyContext);
router.post("/polish", polishSentence);
router.post("/:id/practice", markPracticed);
router.delete("/:id", deletePolishedSentence);

export default router;
