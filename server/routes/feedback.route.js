
import express from "express";

import {
  submitFeedback,
  getMyFeedback,
  getEventFeedback,
  getFeedbackAnalytics,
} from "../controllers/feedback.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

// STUDENT ROUTES
router.post("/submit", authMiddleware, submitFeedback);
router.get("/my", authMiddleware, getMyFeedback);

// AUTHENTICATED EVENT FEEDBACK ROUTES
router.get("/event/:eventId", authMiddleware, getEventFeedback);
router.get("/analytics/:eventId", authMiddleware, getFeedbackAnalytics);

export default router;
