import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  createBriefing,
  listBriefings,
  getBriefingById,
  toggleBriefingItem,
  deleteBriefing
} from "../controllers/warRoomController.js";

const router = express.Router();

router.use(protect);

router.post("/generate", createBriefing);
router.get("/", listBriefings);
router.get("/:id", getBriefingById);
router.patch("/:id/toggle", toggleBriefingItem);
router.delete("/:id", deleteBriefing);

export default router;
