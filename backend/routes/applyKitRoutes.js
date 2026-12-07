import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getApplyKitData,
  updateApplyVault,
  generateApplyOutput,
  deleteSavedApplyItem
} from "../controllers/applyKitController.js";

const router = express.Router();

router.use(protect);

router.get("/", getApplyKitData);
router.put("/vault", updateApplyVault);
router.post("/generate", generateApplyOutput);
router.delete("/saved/:itemId", deleteSavedApplyItem);

export default router;
