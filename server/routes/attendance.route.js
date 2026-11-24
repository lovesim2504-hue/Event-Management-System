
import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  getTeacherAttendanceEvents,
  getEventAttendance,
  markAttendanceByQR,
} from "../controllers/attendance.controller.js";

const router = express.Router();

router.get(
  "/teacher/events",
  authMiddleware,
  getTeacherAttendanceEvents
);

router.get(
  "/events/:eventId",
  authMiddleware,
  getEventAttendance
);

router.post(
  "/scan",
  authMiddleware,
  markAttendanceByQR
);

export default router;
