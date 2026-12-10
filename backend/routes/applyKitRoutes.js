import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getApplyKitData,
  updateApplyVault,
  generateApplyOutput,
  deleteSavedApplyItem,
  getJobApplications,
  createJobApplication,
  updateJobApplication,
  deleteJobApplication
} from "../controllers/applyKitController.js";

const router = express.Router();

router.use(protect);

router.get("/", getApplyKitData);
router.put("/vault", updateApplyVault);
router.post("/generate", generateApplyOutput);
router.delete("/saved/:itemId", deleteSavedApplyItem);

router.get("/applications", getJobApplications);
router.post("/applications", createJobApplication);
router.patch("/applications/:appId", updateJobApplication);
router.delete("/applications/:appId", deleteJobApplication);

export default router;
