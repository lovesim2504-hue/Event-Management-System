
import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  getMyCertificates,
  downloadCertificate,
  verifyCertificate,
} from "../controllers/certificate.controller.js";

const router = express.Router();

// Public verification route: QR code opens this endpoint through the frontend.
router.get("/verify/:certificateId", verifyCertificate);

// Student certificate routes
router.get("/my", authMiddleware, getMyCertificates);
router.get("/download/:eventId", authMiddleware, downloadCertificate);

export default router;
