
import express from "express";

import {
  createEvent,
  getAllEvents,
  getTeacherEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
  markEventCompleted,
} from "../controllers/event.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";
import roleMiddleware from "../middleware/role.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

// =====================================================
// CREATE EVENT
// Teacher creates an event.
// Notification to department HODs will be handled
// inside createEvent in event.controller.js.
// =====================================================

router.post(
  "/create",
  authMiddleware,
  upload.single("banner"),
  createEvent
);

// =====================================================
// GET ALL EVENTS
// =====================================================

router.get(
  "/",
  getAllEvents
);

// =====================================================
// GET TEACHER EVENTS
// =====================================================

router.get(
  "/teacher",
  authMiddleware,
  roleMiddleware("teacher"),
  getTeacherEvents
);

// =====================================================
// GET SINGLE EVENT
// =====================================================

router.get(
  "/:id",
  getSingleEvent
);

// =====================================================
// UPDATE EVENT
// =====================================================

router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("teacher"),
  upload.single("banner"),
  updateEvent
);

// =====================================================
// DELETE EVENT
// =====================================================

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("teacher"),
  deleteEvent
);

// =====================================================
// MARK EVENT AS COMPLETED
// =====================================================

router.patch(
  "/:id/complete",
  authMiddleware,
  roleMiddleware("teacher"),
  markEventCompleted
);

export default router;
