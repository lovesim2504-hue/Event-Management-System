
import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  getEligibleStudents,
  assignStudentResult,
  removeStudentResult,
} from "../controllers/result.controller.js";

const router = express.Router();

// Get students eligible for certificates
router.get(
  "/:eventId/students",
  authMiddleware,
  getEligibleStudents
);

// Assign or update student result
router.post(
  "/:eventId/assign",
  authMiddleware,
  assignStudentResult
);

// Remove student result
router.delete(
  "/:eventId/:studentId",
  authMiddleware,
  removeStudentResult
);

export default router;
