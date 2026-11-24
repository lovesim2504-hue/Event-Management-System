
import express from "express";

import {
  getHODDashboard,

  getPendingTeachers,
  getAllTeachers,
  approveTeacher,
  rejectTeacher,

  getPendingEvents,
  getAllEvents,
  approveEvent,
  rejectEvent,
} from "../controllers/hod.controller.js";

import {
  uploadHODSignature,
} from "../controllers/signature.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";
import roleMiddleware from "../middleware/role.middleware.js";
import signatureUpload from "../middleware/signatureUpload.middleware.js";

const router = express.Router();

// =========================================================
// HOD DASHBOARD
// =========================================================

router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("hod"),
  getHODDashboard
);

// =========================================================
// HOD DIGITAL SIGNATURE
// =========================================================

router.post(
  "/signature",
  authMiddleware,
  roleMiddleware("hod"),
  signatureUpload.single("signature"),
  uploadHODSignature
);

// =========================================================
// TEACHER AUTHORITY
// =========================================================

// GET PENDING TEACHERS
router.get(
  "/teachers/pending",
  authMiddleware,
  roleMiddleware("hod"),
  getPendingTeachers
);

// GET ALL TEACHERS
router.get(
  "/teachers",
  authMiddleware,
  roleMiddleware("hod"),
  getAllTeachers
);

// APPROVE TEACHER
router.put(
  "/teachers/:id/approve",
  authMiddleware,
  roleMiddleware("hod"),
  approveTeacher
);

// REJECT TEACHER
router.put(
  "/teachers/:id/reject",
  authMiddleware,
  roleMiddleware("hod"),
  rejectTeacher
);

// =========================================================
// EVENT AUTHORITY
// =========================================================

// GET PENDING EVENTS
router.get(
  "/events/pending",
  authMiddleware,
  roleMiddleware("hod"),
  getPendingEvents
);

// GET ALL EVENTS
router.get(
  "/events",
  authMiddleware,
  roleMiddleware("hod"),
  getAllEvents
);

// APPROVE EVENT
router.put(
  "/events/:id/approve",
  authMiddleware,
  roleMiddleware("hod"),
  approveEvent
);

// REJECT EVENT
router.put(
  "/events/:id/reject",
  authMiddleware,
  roleMiddleware("hod"),
  rejectEvent
);

export default router;
