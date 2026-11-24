
import mongoose from "mongoose";

// =========================================================
// USER SCHEMA
// =========================================================

const userSchema = new mongoose.Schema(
  {
    // =====================================================
    // USER NAME
    // =====================================================
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // =====================================================
    // EMAIL
    // =====================================================
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // =====================================================
    // PASSWORD
    // =====================================================
    password: {
      type: String,
      required: true,
    },

    // =====================================================
    // ROLE
    // =====================================================
    role: {
      type: String,
      enum: ["student", "teacher", "hod", "superadmin"],
      default: "student",
      required: true,
    },

    // =====================================================
    // DEPARTMENT
    // =====================================================
    department: {
      type: String,
      trim: true,
      default: "",
    },

    // =====================================================
    // INSTITUTION NAME
    // =====================================================
    institutionName: {
      type: String,
      required: true,
      trim: true,
    },

    // =====================================================
    // INSTITUTION CODE
    // =====================================================
    institutionCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    // =====================================================
    // STUDENT ID
    // =====================================================
    studentId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },

    // =====================================================
    // TEACHER ID
    // =====================================================
    teacherId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },

    // =====================================================
    // HOD ID
    // =====================================================
    hodId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },

    // =====================================================
    // DIGITAL SIGNATURE
    // Cloudinary signature image details
    // Used by Principal and HOD accounts
    // =====================================================
    signatureUrl: {
      type: String,
      default: "",
      trim: true,
    },

    signaturePublicId: {
      type: String,
      default: "",
      trim: true,
    },

    // =====================================================
    // ACCOUNT STATUS
    // =====================================================
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },

    rejectionReason: {
      type: String,
      default: "",
      trim: true,
    },

    // =====================================================
    // PASSWORD RESET TOKEN
    // =====================================================
    resetPasswordToken: {
      type: String,
      default: null,
    },

    // =====================================================
    // PASSWORD RESET TOKEN EXPIRY
    // =====================================================
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// =========================================================
// MODEL
// =========================================================

const User = mongoose.model("User", userSchema);

export default User;
