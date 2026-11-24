
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import User from "../models/user.model.js";
import Event from "../models/event.model.js";

import {
  hodCredentialsEmailTemplate,
} from "../utils/hodCredentialsEmail.js";

// =========================================================
// EMAIL TRANSPORTER
// =========================================================

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// =========================================================
// CREATE SUPER ADMIN
// =========================================================

export const createSuperAdmin = async (req, res) => {
  try {
    const email = process.env.SUPER_ADMIN_EMAIL;
    const password = process.env.SUPER_ADMIN_PASSWORD;

    if (!email || !password) {
      return res.status(500).json({
        success: false,
        message: "Super Admin credentials are missing in .env",
      });
    }

    const existingAdmin = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: "Super Admin already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name: "Super Admin",
      email: email.toLowerCase(),
      password: hashedPassword,
      role: "superadmin",
      department: "",
      institutionName: "Kanya Maha Vidyalaya (KMV)",
      institutionCode: "KMV",
      status: "approved",
    });

    return res.status(201).json({
      success: true,
      message: "Super Admin created successfully",
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Create Super Admin Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =========================================================
// GENERATE HOD ID
// Example: KMV-HOD-PGDEPARTME-2026-0001
// =========================================================

const generateHODId = async (department) => {
  const year = new Date().getFullYear();

  const departmentCode = department
    .trim()
    .replace(/[^a-zA-Z0-9]/g, "")
    .substring(0, 10)
    .toUpperCase();

  const prefix = `KMV-HOD-${departmentCode}-${year}-`;

  const lastHOD = await User.findOne({
    role: "hod",
    hodId: {
      $regex: `^${prefix}`,
    },
  }).sort({
    hodId: -1,
  });

  let sequence = 1;

  if (lastHOD && lastHOD.hodId) {
    const lastSequence = parseInt(
      lastHOD.hodId.split("-").pop(),
      10
    );

    if (!isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  return `${prefix}${String(sequence).padStart(4, "0")}`;
};

// =========================================================
// CREATE HOD
// SUPER ADMIN ONLY
// =========================================================

export const createHOD = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      department,
    } = req.body;

    if (!name || !email || !password || !department) {
      return res.status(400).json({
        success: false,
        message:
          "Name, email, password and department are required",
      });
    }

    if (password.trim().length < 6) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters long",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    const hodId = await generateHODId(department);

    const temporaryPassword = password.trim();

    const hashedPassword = await bcrypt.hash(
      temporaryPassword,
      10
    );

    const hod = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "hod",
      department: department.trim(),
      institutionName: "Kanya Maha Vidyalaya (KMV)",
      institutionCode: "KMV",
      hodId,
      status: "approved",
    });

    let emailSent = false;

    try {
      const frontendURL =
        process.env.FRONTEND_URL ||
        "http://localhost:5173";

      const loginUrl = `${frontendURL}/signin`;

      const emailHTML =
        hodCredentialsEmailTemplate({
          name: hod.name,
          email: hod.email,
          hodId: hod.hodId,
          temporaryPassword,
          department: hod.department,
          loginUrl,
        });

      await transporter.sendMail({
        from:
          process.env.SMTP_FROM ||
          process.env.SMTP_USER,
        to: hod.email,
        subject:
          "KMV EventHub - Your HOD Account Credentials",
        html: emailHTML,
      });

      emailSent = true;

      console.log(
        `HOD credentials email sent successfully to ${hod.email}`
      );
    } catch (emailError) {
      console.error(
        "HOD Credential Email Error:",
        emailError
      );

      emailSent = false;
    }

    return res.status(201).json({
      success: true,

      message: emailSent
        ? "HOD created successfully and credentials sent by email"
        : "HOD created successfully, but credential email could not be sent",

      emailSent,

      credentials: {
        hodId: hod.hodId,
        password: temporaryPassword,
      },

      hod: {
        id: hod._id,
        hodId: hod.hodId,
        name: hod.name,
        email: hod.email,
        role: hod.role,
        department: hod.department,
        institutionName: hod.institutionName,
        institutionCode: hod.institutionCode,
        status: hod.status,
      },
    });
  } catch (error) {
    console.error("Create HOD Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =========================================================
// GET ALL HODS
// =========================================================

export const getAllHODs = async (req, res) => {
  try {
    const hods = await User.find({
      role: "hod",
    })
      .select("-password")
      .sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      count: hods.length,
      hods,
    });
  } catch (error) {
    console.error("Get All HODs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch HODs",
    });
  }
};

// =========================================================
// UPDATE HOD
// =========================================================

export const updateHOD = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      name,
      email,
      password,
      department,
      status,
    } = req.body;

    const hod = await User.findOne({
      _id: id,
      role: "hod",
    });

    if (!hod) {
      return res.status(404).json({
        success: false,
        message: "HOD not found",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      hod.name = name.trim();
    }

    if (email !== undefined) {
      const normalizedEmail = email
        .toLowerCase()
        .trim();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: {
          $ne: id,
        },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already exists",
        });
      }

      hod.email = normalizedEmail;
    }

    if (department !== undefined) {
      if (!department.trim()) {
        return res.status(400).json({
          success: false,
          message: "Department cannot be empty",
        });
      }

      if (
        department.trim().toLowerCase() !==
        hod.department.trim().toLowerCase()
      ) {
        hod.department = department.trim();

        hod.hodId = await generateHODId(
          department.trim()
        );
      } else {
        hod.department = department.trim();
      }
    }

    if (status !== undefined) {
      if (
        !["pending", "approved", "rejected"].includes(
          status
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid status",
        });
      }

      hod.status = status;
    }

    if (password && password.trim() !== "") {
      if (password.trim().length < 6) {
        return res.status(400).json({
          success: false,
          message:
            "Password must be at least 6 characters long",
        });
      }

      hod.password = await bcrypt.hash(
        password.trim(),
        10
      );
    }

    await hod.save();

    return res.status(200).json({
      success: true,
      message: "HOD updated successfully",

      hod: {
        id: hod._id,
        hodId: hod.hodId,
        name: hod.name,
        email: hod.email,
        role: hod.role,
        department: hod.department,
        institutionName: hod.institutionName,
        institutionCode: hod.institutionCode,
        status: hod.status,
      },
    });
  } catch (error) {
    console.error("Update HOD Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update HOD",
    });
  }
};

// =========================================================
// DELETE HOD
// =========================================================

export const deleteHOD = async (req, res) => {
  try {
    const { id } = req.params;

    const hod = await User.findOneAndDelete({
      _id: id,
      role: "hod",
    });

    if (!hod) {
      return res.status(404).json({
        success: false,
        message: "HOD not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "HOD deleted successfully",
    });
  } catch (error) {
    console.error("Delete HOD Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete HOD",
    });
  }
};

// =========================================================
// GET DEPARTMENT DETAILS
// HOD + TEACHERS + STUDENTS
// =========================================================

export const getDepartmentDetails = async (req, res) => {
  try {
    const { department } = req.params;

    if (!department) {
      return res.status(400).json({
        success: false,
        message: "Department is required",
      });
    }

    const hod = await User.findOne({
      role: "hod",
      department: department,
    }).select("-password");

    const teachers = await User.find({
      role: "teacher",
      department: department,
    })
      .select("-password")
      .sort({
        name: 1,
      });

    const students = await User.find({
      role: "student",
      department: department,
    })
      .select("-password")
      .sort({
        name: 1,
      });

    return res.status(200).json({
      success: true,
      department,
      hod,
      teachers,
      students,
    });
  } catch (error) {
    console.error(
      "Get Department Details Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch department details",
    });
  }
};

// =========================================================
// GET SUPER ADMIN DASHBOARD
// HODS + TEACHERS + STUDENTS + EVENTS
// SUPER ADMIN ONLY
// =========================================================

export const getSuperAdminDashboard = async (
  req,
  res
) => {
  try {
    // =====================================================
    // GET ALL HODS
    // =====================================================

    const hods = await User.find({
      role: "hod",
    })
      .select("-password")
      .sort({
        name: 1,
      });

    // =====================================================
    // GET ALL TEACHERS
    // =====================================================

    const teachers = await User.find({
      role: "teacher",
    })
      .select("-password")
      .sort({
        name: 1,
      });

    // =====================================================
    // GET ALL STUDENTS
    // =====================================================

    const students = await User.find({
      role: "student",
    })
      .select("-password")
      .sort({
        name: 1,
      });

    // =====================================================
    // GET ALL EVENTS
    // Includes organizer, HOD in-charges and
    // designated event coordinator details.
    // =====================================================

    const events = await Event.find({})
      .populate(
        "organizer",
        "name email department teacherId"
      )
      .populate(
        "inChargeHODs",
        "name email department role hodId signatureUrl"
      )
      .populate(
        "eventCoordinatorHOD",
        "name email department role hodId signatureUrl"
      )
      .sort({
        createdAt: -1,
      });

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(200).json({
      success: true,

      counts: {
        hods: hods.length,
        teachers: teachers.length,
        students: students.length,
        events: events.length,
      },

      hods,
      teachers,
      students,
      events,
    });
  } catch (error) {
    console.error(
      "Get Super Admin Dashboard Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to load Super Admin Dashboard",
      error: error.message,
    });
  }
};
