import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getCalmDrillPack,
  submitCalmSession
} from "../controllers/calmCoachController.js";

const router = express.Router();

router.use(protect);

router.get("/drill-pack", getCalmDrillPack);
router.post("/session", submitCalmSession);

export default router;
