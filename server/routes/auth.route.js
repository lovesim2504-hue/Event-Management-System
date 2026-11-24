import express from "express";

import {
  signup,
  signin,
  googleLogin,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

// =====================================================
// AUTH ROUTES
// =====================================================

// Signup
router.post("/signup", signup);

// Signin
router.post("/signin", signin);

// Google Login
router.post("/google-login", googleLogin);

// =====================================================
// FORGOT PASSWORD
// =====================================================

// Generate password reset token
router.post("/forgot-password", forgotPassword);

// // Reset password using token
router.post("/reset-password/:token", resetPassword);

// =====================================================
// GET AUTHENTICATED USER
// =====================================================

router.get(
  "/me",
  authMiddleware,
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Authenticated user",
      user: req.user,
    });
  }
);

export default router;