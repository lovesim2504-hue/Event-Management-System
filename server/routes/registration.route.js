import express from "express";

import {
  registerForEvent,
  getMyRegistrations,
  getEventParticipants,
} from "../controllers/registration.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";
import roleMiddleware from "../middleware/role.middleware.js";

const router = express.Router();


// =====================================================
// STUDENT EVENT REGISTRATION
// =====================================================

router.post(
  "/",
  authMiddleware,
  roleMiddleware("student"),
  registerForEvent
);


// =====================================================
// STUDENT - VIEW MY REGISTERED EVENTS
// =====================================================

router.get(
  "/my",
  authMiddleware,
  roleMiddleware("student"),
  getMyRegistrations
);


// =====================================================
// TEACHER - VIEW EVENT PARTICIPANTS
// =====================================================

router.get(
  "/event/:eventId/participants",
  authMiddleware,
  roleMiddleware("teacher"),
  getEventParticipants
);


export default router;