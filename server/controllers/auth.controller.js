import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import nodemailer from "nodemailer";
import User from "../models/user.model.js";

import {
  passwordResetEmailTemplate,
} from "../utils/passwordResetEmail.js";
// JWT SECRET


const JWT_SECRET =
  process.env.JWT_SECRET || "eventhub_secret_key";

// GENERATE JWT


const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      userId: user._id,
      role: user.role,
      email: user.email,
    },
    JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
};

// =========================================================
// GENERATE INSTITUTION CODE
// =========================================================

const generateInstitutionCode = (institutionName) => {
  if (!institutionName) {
    return "";
  }

  const cleanName = institutionName
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .replace(/\s+/g, " ");

  if (!cleanName) {
    return "";
  }

  const ignoredWords = new Set([
    "the",
    "of",
    "and",
    "college",
    "university",
    "institute",
    "institution",
    "school",
    "academy",
    "campus",
  ]);

  const words = cleanName
    .split(" ")
    .filter(
      (word) =>
        word &&
        !ignoredWords.has(word.toLowerCase())
    );

  if (words.length === 0) {
    return cleanName
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 6)
      .toUpperCase();
  }

  let code = words
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  if (code.length === 1) {
    code = words[0]
      .substring(0, 3)
      .toUpperCase();
  }

  return code.substring(0, 6);
};

// =========================================================
// GENERATE DEPARTMENT CODE
// =========================================================

const generateDepartmentCode = (department) => {
  if (!department) {
    return "GEN";
  }

  const cleanDepartment = department
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .replace(/\s+/g, " ");

  if (!cleanDepartment) {
    return "GEN";
  }

  const words = cleanDepartment.split(" ");

  if (
    cleanDepartment.replace(/\s/g, "").length <= 4
  ) {
    return cleanDepartment
      .replace(/\s/g, "")
      .toUpperCase();
  }

  let code = words
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  if (!code) {
    code = cleanDepartment
      .replace(/\s/g, "")
      .substring(0, 4)
      .toUpperCase();
  }

  return code.substring(0, 4);
};

// =========================================================
// GET NEXT STUDENT NUMBER
// =========================================================

const generateStudentId = async (
  institutionCode,
  department
) => {
  const year = new Date().getFullYear();

  const departmentCode =
    generateDepartmentCode(department);

  const prefix =
    `${institutionCode}-${departmentCode}-${year}-`;

  const existingStudents = await User.find({
    studentId: {
      $regex: `^${prefix}`,
      $options: "i",
    },
  })
    .select("studentId")
    .lean();

  let nextNumber = 1;

  existingStudents.forEach((student) => {
    if (!student.studentId) {
      return;
    }

    const parts =
      student.studentId.split("-");

    const lastPart =
      parts[parts.length - 1];

    const number =
      parseInt(lastPart, 10);

    if (
      !isNaN(number) &&
      number >= nextNumber
    ) {
      nextNumber = number + 1;
    }
  });

  return `${prefix}${String(nextNumber).padStart(
    4,
    "0"
  )}`;
};

// =========================================================
// GET NEXT TEACHER NUMBER
// =========================================================

const generateTeacherId = async (
  institutionCode
) => {
  const year = new Date().getFullYear();

  const prefix =
    `${institutionCode}-TH-${year}-`;

  const existingTeachers = await User.find({
    teacherId: {
      $regex: `^${prefix}`,
      $options: "i",
    },
  })
    .select("teacherId")
    .lean();

  let nextNumber = 1;

  existingTeachers.forEach((teacher) => {
    if (!teacher.teacherId) {
      return;
    }

    const parts =
      teacher.teacherId.split("-");

    const lastPart =
      parts[parts.length - 1];

    const number =
      parseInt(lastPart, 10);

    if (
      !isNaN(number) &&
      number >= nextNumber
    ) {
      nextNumber = number + 1;
    }
  });

  return `${prefix}${String(nextNumber).padStart(
    4,
    "0"
  )}`;
};

// =========================================================
// SIGN UP
// =========================================================

export const signup = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      institutionName,
      institutionCode,
      studentId,
      teacherId,
      hodId,
      status,
    } = req.body;

    // =====================================================
    // REQUIRED FIELDS
    // =====================================================

    if (
      !name ||
      !email ||
      !password ||
      !institutionName
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please fill all required fields.",
      });
    }

    // =====================================================
    // CLEAN VALUES
    // =====================================================

    const cleanName =
      name.trim();

    const normalizedEmail =
      email.trim().toLowerCase();

    const cleanInstitutionName =
      institutionName.trim();

    const cleanDepartment =
      department?.trim() || "";

    // =====================================================
    // EMAIL VALIDATION
    // =====================================================

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message:
          "Please enter a valid email address.",
      });
    }

    // =====================================================
    // PASSWORD VALIDATION
    // =====================================================

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters long.",
      });
    }

    // =====================================================
    // CHECK EXISTING USER
    // =====================================================

    const existingUser =
      await User.findOne({
        email: normalizedEmail,
      });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          "An account with this email already exists.",
      });
    }

    // =====================================================
    // ROLE
    // =====================================================

    const userRole =
      role || "student";

    if (
      ![
        "student",
        "teacher",
        "hod",
        "superadmin",
      ].includes(userRole)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    // =====================================================
    // SIGNUP ROLE RESTRICTION
    // =====================================================

    if (
      userRole === "hod" ||
      userRole === "superadmin"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "HOD and Super Admin accounts cannot be created through public signup.",
      });
    }

    // =====================================================
    // AUTOMATIC INSTITUTION CODE
    // =====================================================

    let generatedInstitutionCode =
      institutionCode?.trim().toUpperCase();

    if (!generatedInstitutionCode) {
      generatedInstitutionCode =
        generateInstitutionCode(
          cleanInstitutionName
        );
    }

    if (!generatedInstitutionCode) {
      return res.status(400).json({
        success: false,
        message:
          "Unable to generate institution code from institution name.",
      });
    }

    // =====================================================
    // PASSWORD HASH
    // =====================================================

    const hashedPassword =
      await bcrypt.hash(password, 10);

    // =====================================================
    // AUTOMATIC ID GENERATION
    // =====================================================

    let generatedStudentId =
      studentId || undefined;

    let generatedTeacherId =
      teacherId || undefined;

    // =====================================================
    // STUDENT ID
    // =====================================================

    if (
      userRole === "student" &&
      !generatedStudentId
    ) {
      generatedStudentId =
        await generateStudentId(
          generatedInstitutionCode,
          cleanDepartment
        );
    }

    // =====================================================
    // TEACHER ID
    // =====================================================

    if (
      userRole === "teacher" &&
      !generatedTeacherId
    ) {
      generatedTeacherId =
        await generateTeacherId(
          generatedInstitutionCode
        );
    }

    // =====================================================
    // STATUS
    // =====================================================

    let generatedStatus =
      status || "approved";

    if (userRole === "teacher") {
      generatedStatus = "pending";
    }

    // =====================================================
    // CREATE USER
    // =====================================================

    const user = await User.create({
      name: cleanName,

      email: normalizedEmail,

      password: hashedPassword,

      role: userRole,

      department: cleanDepartment,

      institutionName:
        cleanInstitutionName,

      institutionCode:
        generatedInstitutionCode,

      studentId:
        generatedStudentId,

      teacherId:
        generatedTeacherId,

      hodId:
        hodId || undefined,

      status:
        generatedStatus,
    });

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(201).json({
      success: true,

      message:
        userRole === "teacher"
          ? "Teacher account created successfully. Your account is pending HOD approval."
          : "Account created successfully.",

      user: {
        id: user._id,

        _id: user._id,

        name: user.name,

        email: user.email,

        role: user.role,

        department:
          user.department,

        institutionName:
          user.institutionName,

        institutionCode:
          user.institutionCode,

        studentId:
          user.studentId,

        teacherId:
          user.teacherId,

        hodId:
          user.hodId,

        status:
          user.status,
      },
    });
  } catch (error) {
    console.error(
      "SIGNUP ERROR:",
      error
    );

    // =====================================================
    // DUPLICATE KEY ERROR
    // =====================================================

    if (error.code === 11000) {
      const duplicateField =
        Object.keys(
          error.keyPattern || {}
        )[0];

      let message =
        "A user with this information already exists.";

      if (duplicateField === "email") {
        message =
          "An account with this email already exists.";
      }

      if (duplicateField === "studentId") {
        message =
          "Student ID already exists. Please try again.";
      }

      if (duplicateField === "teacherId") {
        message =
          "Teacher ID already exists. Please try again.";
      }

      if (duplicateField === "hodId") {
        message =
          "HOD ID already exists.";
      }

      return res.status(409).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        "Server error while creating account.",
      error: error.message,
    });
  }
};

// SIGN IN

export const signin = async (req, res) => {
  try {
    const {
      email,
      hodId,
      password,
    } = req.body;

    // REQUIRED FIELDS

    if ((!email && !hodId) || !password) {
      return res.status(400).json({
        success: false,
        message:
          "Email or HOD ID and password are required.",
      });
    }
    let user;
   
    // HOD LOGIN

    if (hodId) {
      const normalizedHODId =
        hodId.trim().toUpperCase();

      user = await User.findOne({
        hodId: normalizedHODId,
        role: "hod",
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message:
            "Invalid HOD ID or password.",
        });
      }
    }
    // STUDENT / TEACHER / SUPER ADMIN

    else {
      const normalizedEmail =
        email.trim().toLowerCase();

      user = await User.findOne({
        email: normalizedEmail,
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message:
            "Invalid email or password.",
        });
      }

      // ===================================================
      // HOD MUST USE HOD ID
      // ===================================================

      if (user.role === "hod") {
        return res.status(403).json({
          success: false,
          message:
            "HODs must login using their HOD ID.",
        });
      }
    }

    // =====================================================
    // PASSWORD CHECK
    // =====================================================

    const isPasswordCorrect =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: hodId
          ? "Invalid HOD ID or password."
          : "Invalid email or password.",
      });
    }

    // =====================================================
    // TEACHER STATUS CHECK
    // =====================================================

    if (
      user.role === "teacher" &&
      user.status === "pending"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Your teacher account is still pending approval.",
      });
    }

    if (
      user.role === "teacher" &&
      user.status === "rejected"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Your teacher account has been rejected.",
      });
    }

    // =====================================================
    // TOKEN
    // =====================================================

    const token =
      generateToken(user);

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(200).json({
      success: true,

      message:
        "Login successful.",

      token,

      user: {
        id: user._id,

        _id: user._id,

        name: user.name,

        email: user.email,

        role: user.role,

        department:
          user.department,

        institutionName:
          user.institutionName,

        institutionCode:
          user.institutionCode,

        studentId:
          user.studentId,

        teacherId:
          user.teacherId,

        hodId:
          user.hodId,

        status:
          user.status,
      },
    });
  } catch (error) {
    console.error(
      "SIGNIN ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while signing in.",
      error: error.message,
    });
  }
};
// =========================================================
// GOOGLE LOGIN
// =========================================================

export const googleLogin = async (
  req,
  res
) => {
  try {
    return res.status(501).json({
      success: false,
      message:
        "Google login functionality is currently unavailable.",
    });
  } catch (error) {
    console.error(
      "GOOGLE LOGIN ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error during Google login.",
    });
  }
};

// =========================================================
// EMAIL TRANSPORTER
// =========================================================

const transporter =
  nodemailer.createTransport({
    service: "Gmail",

    auth: {
      user: process.env.SMTP_USER,

      pass: process.env.SMTP_PASS,
    },
  });

// =========================================================
// FORGOT PASSWORD
// =========================================================

export const forgotPassword = async (
  req,
  res
) => {
  try {
    const { email } = req.body;

    // =====================================================
    // VALIDATE EMAIL
    // =====================================================

    if (!email) {
      return res.status(400).json({
        success: false,
        message:
          "Email is required.",
      });
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    // =====================================================
    // FIND USER
    // =====================================================

    const user =
      await User.findOne({
        email: normalizedEmail,
      });

    // =====================================================
    // SECURITY
    // =====================================================

    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          "If an account exists with this email, a password reset link will be sent.",
      });
    }

    // =====================================================
    // GENERATE RESET TOKEN
    // =====================================================

    const resetToken =
      crypto
        .randomBytes(32)
        .toString("hex");

    // =====================================================
    // HASH TOKEN
    // =====================================================

    const hashedResetToken =
      crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    // =====================================================
    // TOKEN EXPIRY
    // =====================================================

    const resetTokenExpiry =
      Date.now() +
      15 * 60 * 1000;

    user.resetPasswordToken =
      hashedResetToken;

    user.resetPasswordExpires =
      resetTokenExpiry;

    await user.save();

    // =====================================================
    // RESET URL
    // =====================================================

    const frontendURL =
      process.env.FRONTEND_URL ||
      "http://localhost:5173";

    const resetURL =
      `${frontendURL}/reset-password/${resetToken}`;

    // =====================================================
    // CREATE EMAIL HTML
    // =====================================================
    //
    // IMPORTANT:
    // The complete email design is now stored in:
    //
    // utils/passwordResetEmail.js
    //
    // =====================================================

    const emailHTML =
      passwordResetEmailTemplate({
        name: user.name,
        resetLink: resetURL,
      });

    // =====================================================
    // EMAIL SENDER
    // =====================================================

    const mailFrom =
      process.env.SMTP_FROM ||
      process.env.SMTP_USER;

    // =====================================================
    // SEND EMAIL
    // =====================================================

    await transporter.sendMail({
      from: mailFrom,

      to: user.email,

      subject:
        "KMV EventHub - Password Reset",

      html: emailHTML,
    });

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(200).json({
      success: true,

      message:
        "If an account exists with this email, a password reset link will be sent.",
    });
  } catch (error) {
    console.error(
      "FORGOT PASSWORD ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while processing password reset.",
    });
  }
};

// =========================================================
// RESET PASSWORD
// =========================================================

export const resetPassword = async (
  req,
  res
) => {
  try {
    const {
      token,
    } = req.params;

    const {
      password,
      confirmPassword,
    } = req.body;

    // =====================================================
    // VALIDATION
    // =====================================================

    if (!token) {
      return res.status(400).json({
        success: false,
        message:
          "Password reset token is required.",
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message:
          "New password is required.",
      });
    }

    // =====================================================
    // PASSWORD LENGTH
    // =====================================================

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters long.",
      });
    }

    // =====================================================
    // CONFIRM PASSWORD
    // =====================================================

    if (
      confirmPassword &&
      password !== confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Passwords do not match.",
      });
    }

    // =====================================================
    // HASH TOKEN
    // =====================================================

    const hashedToken =
      crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    // =====================================================
    // FIND USER
    // =====================================================

    const user =
      await User.findOne({
        resetPasswordToken:
          hashedToken,

        resetPasswordExpires: {
          $gt: new Date(),
        },
      });

    // =====================================================
    // INVALID / EXPIRED TOKEN
    // =====================================================

    if (!user) {
      return res.status(400).json({
        success: false,
        message:
          "Password reset token is invalid or has expired.",
      });
    }

    // =====================================================
    // HASH NEW PASSWORD
    // =====================================================

    const hashedPassword =
      await bcrypt.hash(
        password,
        10
      );

    // =====================================================
    // UPDATE PASSWORD
    // =====================================================

    user.password =
      hashedPassword;

    // =====================================================
    // CLEAR RESET TOKEN
    // =====================================================

    user.resetPasswordToken =
      null;

    user.resetPasswordExpires =
      null;

    await user.save();

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(200).json({
      success: true,

      message:
        "Password reset successfully. You can now sign in with your new password.",
    });
  } catch (error) {
    console.error(
      "RESET PASSWORD ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while resetting password.",
    });
  }
};

// =========================================================
// GET CURRENT USER
// =========================================================

export const getCurrentUser = async (
  req,
  res
) => {
  try {
    const userId =
      req.user?.id ||
      req.user?._id ||
      req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message:
          "User authentication required.",
      });
    }

    const user =
      await User.findById(
        userId
      ).select(
        "-password -resetPasswordToken -resetPasswordExpires"
      );

    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error(
      "GET CURRENT USER ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error.",
    });
  }
};
