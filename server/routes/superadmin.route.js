
import express from "express";

import {
  createSuperAdmin,
  createHOD,
  getAllHODs,
  updateHOD,
  deleteHOD,
  getDepartmentDetails,
  getSuperAdminDashboard,
} from "../controllers/superadmin.controller.js";

import {
  uploadPrincipalSignature,
  assignEventCoordinator,
} from "../controllers/signature.controller.js";

import superAdminMiddleware from "../middleware/superadmin.middleware.js";
import signatureUpload from "../middleware/signatureUpload.middleware.js";

const router = express.Router();

// =========================================================
// INITIAL SUPER ADMIN CREATION
// =========================================================

router.post(
  "/create",
  createSuperAdmin
);

// =========================================================
// SUPER ADMIN DASHBOARD
// =========================================================

router.get(
  "/dashboard",
  superAdminMiddleware,
  getSuperAdminDashboard
);

// =========================================================
// CREATE HOD
// =========================================================

router.post(
  "/hod/create",
  superAdminMiddleware,
  createHOD
);

// =========================================================
// GET ALL HODS
// =========================================================

router.get(
  "/hods",
  superAdminMiddleware,
  getAllHODs
);

// =========================================================
// UPDATE HOD
// =========================================================

router.put(
  "/hod/:id",
  superAdminMiddleware,
  updateHOD
);

// =========================================================
// DELETE HOD
// =========================================================

router.delete(
  "/hod/:id",
  superAdminMiddleware,
  deleteHOD
);

// =========================================================
// GET DEPARTMENT DETAILS
// =========================================================

router.get(
  "/department/:department",
  superAdminMiddleware,
  getDepartmentDetails
);

// =========================================================
// UPLOAD PRINCIPAL SIGNATURE
// SUPER ADMIN ONLY
// =========================================================

router.post(
  "/principal/signature",
  superAdminMiddleware,
  signatureUpload.single("signature"),
  uploadPrincipalSignature
);

// =========================================================
// ASSIGN EVENT COORDINATOR
// SUPER ADMIN ONLY
// =========================================================

router.put(
  "/event/:eventId/coordinator",
  superAdminMiddleware,
  assignEventCoordinator
);

export default router;
