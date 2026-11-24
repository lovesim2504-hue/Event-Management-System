
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import path from "path";
import { fileURLToPath } from "url";

import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import Attendance from "../models/attendance.model.js";
import User from "../models/user.model.js";
import EventResult from "../models/eventResult.model.js";
import Certificate from "../models/certificate.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOGO_PATH = path.join(__dirname, "../assets/kmv-logo.png");

const getUserId = (req) =>
  req.user?._id || req.user?.id || req.user?.userId;

// =====================================================
// INDIA DATE HELPERS
// =====================================================

const getIndiaDateKey = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const hasEventDatePassed = (eventDate) => {
  if (!eventDate) return false;

  const date = new Date(eventDate);

  if (Number.isNaN(date.getTime())) return false;

  return getIndiaDateKey(date) < getIndiaDateKey(new Date());
};

// =====================================================
// DEPARTMENT HELPERS
// =====================================================

const normalizeDepartment = (department) => {
  return String(department || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

// =====================================================
// CERTIFICATE HELPERS
// =====================================================

const getCertificateId = (eventId, studentId) =>
  `KMV-${String(eventId).slice(-6).toUpperCase()}-${String(
    studentId
  ).slice(-6).toUpperCase()}`;

const getEligibleStudent = async (req) => {
  const userId = getUserId(req);

  if (!userId) {
    const error = new Error(
      "Please sign in to access certificates."
    );
    error.status = 401;
    throw error;
  }

  const student = await User.findById(userId);

  if (!student) {
    const error = new Error("Student account not found.");
    error.status = 404;
    throw error;
  }

  if (student.role !== "student") {
    const error = new Error(
      "Only students can access student certificates."
    );
    error.status = 403;
    throw error;
  }

  return student;
};

// =====================================================
// VERIFY CERTIFICATE ELIGIBILITY
// =====================================================

const verifyCertificateEligibility = async (
  studentId,
  eventId
) => {
  const event = await Event.findById(eventId).populate(
    "organizer",
    "name department"
  );

  if (!event) {
    const error = new Error("Event not found.");
    error.status = 404;
    throw error;
  }

  if (!event.isCompleted) {
    const error = new Error(
      "Certificates are available after the teacher marks the event as completed."
    );
    error.status = 403;
    throw error;
  }

  if (!hasEventDatePassed(event.date)) {
    const error = new Error(
      "Your certificate will be available after the event date has passed."
    );
    error.status = 403;
    throw error;
  }

  const registration = await Registration.findOne({
    studentId,
    eventId: event._id,
    status: "registered",
  });

  if (!registration) {
    const error = new Error(
      "An active registration for this event was not found."
    );
    error.status = 403;
    throw error;
  }

  const attendance = await Attendance.findOne({
    eventId: event._id,
    studentId,
    status: "present",
  });

  if (!attendance) {
    const error = new Error(
      "Certificate unavailable. Your attendance has not been marked present."
    );
    error.status = 403;
    throw error;
  }

  return {
    event,
    registration,
    attendance,
  };
};

// =====================================================
// DOWNLOAD AND PREPARE SIGNATURE AS PNG
// =====================================================

const downloadSignatureBuffer = async (signatureUrl, designation) => {
  if (!signatureUrl) {
    const error = new Error(
      `${designation} signature has not been uploaded yet.`
    );
    error.status = 400;
    throw error;
  }

  try {
    console.log(`\n========== ${designation} SIGNATURE DEBUG ==========`);

    // Check the stored Cloudinary URL.
    console.log("Signature URL:", signatureUrl);

    const response = await fetch(signatureUrl);

    console.log("Cloudinary HTTP Status:", response.status);
    console.log(
      "Cloudinary Content Type:",
      response.headers.get("content-type")
    );

    if (!response.ok) {
      const responseBody = await response.text();

      console.error(
        `${designation} Cloudinary Response:`,
        responseBody
      );

      throw new Error(
        `Cloudinary returned HTTP ${response.status}: ${responseBody}`
      );
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.startsWith("image/")) {
      const responseBody = await response.text();

      console.error(
        `${designation} returned invalid content:`,
        responseBody
      );

      throw new Error(
        `${designation} signature URL did not return an image.`
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (!buffer.length) {
      throw new Error(
        `${designation} signature image is empty.`
      );
    }

    console.log(
      `${designation} signature downloaded successfully.`,
      buffer.length,
      "bytes"
    );

    console.log("================================================\n");

    return buffer;

  } catch (error) {
    console.error(
      `${designation} signature download failed:`,
      error.message
    );

    const newError = new Error(
      `Unable to prepare the ${designation} signature. Check the Cloudinary URL and upload settings.`
    );

    newError.status = 502;
    throw newError;
  }
};


// =====================================================
// GET PRINCIPAL AND AUTOMATIC DEPARTMENT HOD SIGNATURES
// =====================================================

const getCertificateSignatures = async (event) => {
  // ---------------------------------------------------
  // 1. PRINCIPAL SIGNATURE
  // ---------------------------------------------------

  const principal = await User.findOne({
    role: "superadmin",
    signatureUrl: {
      $exists: true,
      $ne: "",
    },
  })
    .select("name role signatureUrl")
    .sort({ updatedAt: -1 });

  if (!principal) {
    const error = new Error(
      "Principal signature is not available. Please ask the Super Admin to upload it."
    );

    error.status = 400;
    throw error;
  }

  // ---------------------------------------------------
  // 2. IDENTIFY EVENT DEPARTMENT
  // ---------------------------------------------------

  const eventDepartment =
    event.department ||
    event.organizer?.department ||
    "";

  if (!eventDepartment) {
    const error = new Error(
      "The department for this event could not be identified. Please check the event department."
    );

    error.status = 400;
    throw error;
  }

  const normalizedEventDepartment =
    normalizeDepartment(eventDepartment);

  // ---------------------------------------------------
  // 3. FIND MATCHING HOD AUTOMATICALLY
  // ---------------------------------------------------

  const hodList = await User.find({
    role: "hod",
  })
    .select("name role department signatureUrl")
    .sort({ updatedAt: -1 });

  const matchingHODs = hodList.filter((hod) => {
    return (
      normalizeDepartment(hod.department) ===
      normalizedEventDepartment
    );
  });

  if (matchingHODs.length === 0) {
    const error = new Error(
      `No HOD account was found for the ${eventDepartment} department. Please ask the Super Admin to check the HOD department details.`
    );

    error.status = 400;
    throw error;
  }

  const departmentHOD =
    matchingHODs.find((hod) => Boolean(hod.signatureUrl)) ||
    matchingHODs[0];

  if (!departmentHOD.signatureUrl) {
    const error = new Error(
      `The HOD of ${eventDepartment} has not uploaded a digital signature yet. Please ask the HOD to upload their signature from the HOD Dashboard.`
    );

    error.status = 400;
    throw error;
  }

  // ---------------------------------------------------
  // 4. DOWNLOAD BOTH SIGNATURES
  // ---------------------------------------------------

  const [
    principalBuffer,
    hodBuffer,
  ] = await Promise.all([
    downloadSignatureBuffer(
      principal.signatureUrl,
      "Principal"
    ),

    downloadSignatureBuffer(
      departmentHOD.signatureUrl,
      "Department HOD"
    ),
  ]);

  return {
    principalName: principal.name || "Principal",
    principalBuffer,

    hodName: departmentHOD.name || "Department HOD",
    hodBuffer,
  };
};

// =====================================================
// VERIFICATION URL
// =====================================================

const getVerificationUrl = (certificateId) => {
  const baseUrl =
    process.env.CERTIFICATE_VERIFY_URL ||
    process.env.FRONTEND_URL ||
    "http://localhost:5173";

  return `${baseUrl.replace(/\/$/, "")}/verify-certificate/${encodeURIComponent(
    certificateId
  )}`;
};

// =====================================================
// RESULT POSITION
// =====================================================

const getPositionLabel = (position) => {
  const labels = {
    first: "FIRST POSITION",
    second: "SECOND POSITION",
    third: "THIRD POSITION",
  };

  return labels[position] || "";
};

// =====================================================
// FORMAT EVENT DATE
// =====================================================

const formatEventDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

// =====================================================
// GET MY CERTIFICATES
// GET /api/v1/certificates/my
// =====================================================

export const getMyCertificates = async (req, res) => {
  try {
    const student = await getEligibleStudent(req);

    const attendanceRecords = await Attendance.find({
      studentId: student._id,
      status: "present",
    }).populate("eventId");

    const certificates = [];

    for (const record of attendanceRecords) {
      const event = record.eventId;

      if (
        !event ||
        !event.isCompleted ||
        !hasEventDatePassed(event.date)
      ) {
        continue;
      }

      const registration = await Registration.findOne({
        studentId: student._id,
        eventId: event._id,
        status: "registered",
      });

      if (!registration) continue;

      const result = await EventResult.findOne({
        eventId: event._id,
        studentId: student._id,
      });

      const certificateId = getCertificateId(
        event._id,
        student._id
      );

      certificates.push({
        eventId: String(event._id),
        eventTitle: event.title,
        eventDate: event.date,
        certificateId,
        attendanceStatus: "present",
        certificateType: result
          ? "achievement"
          : "participation",
        position: result?.position || null,
        positionLabel: getPositionLabel(result?.position),
        eligible: true,
      });
    }

    return res.status(200).json({
      success: true,
      count: certificates.length,
      certificates,
    });
  } catch (error) {
    console.error("Get certificates error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.message || "Unable to load certificates.",
    });
  }
};

// =====================================================
// DOWNLOAD CERTIFICATE PDF
// GET /api/v1/certificates/download/:eventId
// =====================================================

export const downloadCertificate = async (req, res) => {
  try {
    const student = await getEligibleStudent(req);

    const { eventId } = req.params;

    const { event } = await verifyCertificateEligibility(
      student._id,
      eventId
    );

    // Automatically fetch Principal and matching
    // Department HOD signatures.

    const signatures = await getCertificateSignatures(event);

    const result = await EventResult.findOne({
      eventId: event._id,
      studentId: student._id,
    });

    const certificateId = getCertificateId(
      event._id,
      student._id
    );

    const certificateType = result
      ? "achievement"
      : "participation";

    const position = result?.position || null;

    const issuerId =
      event.organizer?._id ||
      event.organizer ||
      student._id;

    // Save or update certificate record.

    const certificate = await Certificate.findOneAndUpdate(
      {
        studentId: student._id,
        eventId: event._id,
      },
      {
        $set: {
          resultId: result?._id || null,
          certificateType,
          position,
          issuedBy: issuerId,
        },

        $setOnInsert: {
          certificateId,
          studentId: student._id,
          eventId: event._id,
          issuedAt: new Date(),
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      }
    );

    const studentName = student.name || "KMV Student";

    const eventTitle = event.title || "College Event";

    const eventDate = formatEventDate(event.date);

    const verificationUrl = getVerificationUrl(
      certificate.certificateId
    );

    const qrDataUrl = await QRCode.toDataURL(
      verificationUrl,
      {
        errorCorrectionLevel: "H",
        margin: 2,
        width: 220,
        color: {
          dark: "#24478f",
          light: "#ffffff",
        },
      }
    );

    const qrBuffer = Buffer.from(
      qrDataUrl.split(",")[1],
      "base64"
    );

    const safeFileName =
      `KMV-Certificate-${certificate.certificateId}.pdf`;

    res.setHeader(
      "Content-Type",
      "application/pdf"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFileName}"`
    );

    res.setHeader(
      "Cache-Control",
      "no-store"
    );

    const pdf = new PDFDocument({
      size: "A4",
      layout: "landscape",

      margins: {
        top: 35,
        bottom: 35,
        left: 35,
        right: 35,
      },

      info: {
        Title: `KMV ${certificateType} Certificate - ${eventTitle}`,
        Author: "Kanya Maha Vidyalaya - KMV EVENTHUB",
        Subject: "Verified college event certificate",
      },
    });

    pdf.on("error", (error) => {
      console.error("Certificate PDF error:", error);

      if (!res.headersSent) {
        res.status(500).end(
          "Unable to generate certificate."
        );
      } else {
        res.destroy(error);
      }
    });

    pdf.pipe(res);

    const W = 841.89;
    const H = 595.28;
    const center = W / 2;

    const blue = "#24478f";
    const royalBlue = "#315bb5";
    const gold = "#b78a32";
    const lightGold = "#e8d7a7";
    const grey = "#64748b";

    // =================================================
    // BACKGROUND
    // =================================================

    pdf.rect(0, 0, W, H).fill("#fffdf9");

    // Outer border.

    pdf.lineWidth(5)
      .strokeColor(royalBlue)
      .rect(19, 19, W - 38, H - 38)
      .stroke();

    // Inner border.

    pdf.lineWidth(1.5)
      .strokeColor(gold)
      .rect(29, 29, W - 58, H - 58)
      .stroke();

    pdf.lineWidth(0.7)
      .strokeColor(lightGold)
      .rect(38, 38, W - 76, H - 76)
      .stroke();

    // =================================================
    // DECORATIVE CORNERS
    // =================================================

    const drawCorner = (x, y, sx, sy) => {
      pdf.save();

      pdf.lineWidth(2).strokeColor(gold);

      pdf.moveTo(x, y + sy * 42)
        .lineTo(x, y)
        .lineTo(x + sx * 42, y)
        .stroke();

      pdf.circle(x + sx * 7, y + sy * 7, 3)
        .fill(gold);

      pdf.restore();
    };

    drawCorner(43, 43, 1, 1);
    drawCorner(W - 43, 43, -1, 1);
    drawCorner(43, H - 43, 1, -1);
    drawCorner(W - 43, H - 43, -1, -1);

    // =================================================
    // COLLEGE LOGO WATERMARK
    // =================================================

    try {
      pdf.save();

      pdf.opacity(0.055);

      pdf.image(LOGO_PATH, center - 105, 170, {
        fit: [210, 210],
        align: "center",
        valign: "center",
      });

      pdf.restore();
    } catch (logoError) {
      console.warn(
        "Unable to draw logo watermark:",
        logoError.message
      );
    }

    // =================================================
    // COLLEGE LOGO
    // =================================================

    try {
      pdf.image(LOGO_PATH, center - 31, 48, {
        fit: [62, 58],
        align: "center",
        valign: "center",
      });
    } catch (logoError) {
      console.warn(
        "Unable to draw college logo:",
        logoError.message
      );
    }

    // =================================================
    // COLLEGE NAME
    // =================================================

    pdf.fillColor(blue)
      .font("Helvetica-Bold")
      .fontSize(19)
      .text("KANYA MAHA VIDYALAYA", 100, 111, {
        align: "center",
        width: W - 200,
      });

    pdf.fillColor(grey)
      .font("Helvetica")
      .fontSize(9)
      .text(
        "JALANDHAR  |  KMV EVENTHUB",
        100,
        137,
        {
          align: "center",
          width: W - 200,
          characterSpacing: 2,
        }
      );

    // Gold divider.

    pdf.moveTo(270, 158)
      .lineTo(W - 270, 158)
      .lineWidth(2)
      .strokeColor(gold)
      .stroke();

    // =================================================
    // CERTIFICATE HEADING
    // =================================================

    pdf.fillColor(royalBlue)
      .font("Helvetica-Bold")
      .fontSize(31)
      .text("CERTIFICATE", 70, 177, {
        align: "center",
        width: W - 140,
      });

    pdf.fillColor(gold)
      .font("Helvetica-Bold")
      .fontSize(14)
      .text(
        certificateType === "achievement"
          ? "OF ACHIEVEMENT"
          : "OF PARTICIPATION",
        70,
        215,
        {
          align: "center",
          width: W - 140,
          characterSpacing: 2.5,
        }
      );

    // =================================================
    // STUDENT DETAILS
    // =================================================

    pdf.fillColor("#475569")
      .font("Helvetica")
      .fontSize(12)
      .text(
        "This certificate is proudly presented to",
        80,
        255,
        {
          align: "center",
          width: W - 160,
        }
      );

    pdf.fillColor(blue)
      .font("Helvetica-Bold")
      .fontSize(27)
      .text(studentName, 90, 281, {
        align: "center",
        width: W - 180,
        ellipsis: true,
      });

    pdf.moveTo(220, 322)
      .lineTo(W - 220, 322)
      .lineWidth(1)
      .strokeColor(lightGold)
      .stroke();

    // =================================================
    // ACHIEVEMENT / PARTICIPATION DETAILS
    // =================================================

    if (certificateType === "achievement") {
      pdf.fillColor(gold)
        .font("Helvetica-Bold")
        .fontSize(16)
        .text(
          getPositionLabel(position),
          80,
          338,
          {
            align: "center",
            width: W - 160,
            characterSpacing: 1.5,
          }
        );

      pdf.fillColor("#475569")
        .font("Helvetica")
        .fontSize(11)
        .text(
          "for outstanding performance in",
          80,
          365,
          {
            align: "center",
            width: W - 160,
          }
        );
    } else {
      pdf.fillColor("#475569")
        .font("Helvetica")
        .fontSize(12)
        .text(
          "for successfully attending and participating in",
          80,
          345,
          {
            align: "center",
            width: W - 160,
          }
        );
    }

    pdf.fillColor(blue)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(eventTitle, 100, 389, {
        align: "center",
        width: W - 200,
        ellipsis: true,
      });

    pdf.fillColor("#475569")
      .font("Helvetica")
      .fontSize(10)
      .text(`Event Date: ${eventDate}`, 100, 421, {
        align: "center",
        width: W - 200,
      });

    // =================================================
    // PRINCIPAL DIGITAL SIGNATURE
    // =================================================

    pdf.image(
      signatures.principalBuffer,
      110,
      438,
      {
        fit: [140, 36],
        align: "center",
        valign: "center",
      }
    );

    pdf.fillColor(blue)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(
        signatures.principalName,
        105,
        477,
        {
          width: 150,
          align: "center",
          ellipsis: true,
        }
      );

    pdf.moveTo(105, 492)
      .lineTo(255, 492)
      .lineWidth(0.8)
      .strokeColor("#94a3b8")
      .stroke();

    pdf.fillColor(grey)
      .font("Helvetica")
      .fontSize(9)
      .text("Principal", 105, 498, {
        width: 150,
        align: "center",
      });

    // =================================================
    // AUTOMATIC DEPARTMENT HOD DIGITAL SIGNATURE
    // =================================================

    pdf.image(
      signatures.hodBuffer,
      350,
      438,
      {
        fit: [140, 36],
        align: "center",
        valign: "center",
      }
    );

    pdf.fillColor(blue)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(
        signatures.hodName,
        330,
        477,
        {
          width: 180,
          align: "center",
          ellipsis: true,
        }
      );

    pdf.moveTo(330, 492)
      .lineTo(510, 492)
      .lineWidth(0.8)
      .strokeColor("#94a3b8")
      .stroke();

    pdf.fillColor(grey)
      .font("Helvetica")
      .fontSize(9)
      .text(
        "Department HOD",
        330,
        498,
        {
          width: 180,
          align: "center",
        }
      );

    // =================================================
    // CERTIFICATE ID
    // =================================================

    pdf.fillColor(grey)
      .font("Helvetica")
      .fontSize(8)
      .text(
        `Certificate ID: ${certificate.certificateId}`,
        80,
        548,
        {
          width: 620,
          align: "center",
        }
      );

    // =================================================
    // QR VERIFICATION
    // =================================================

    pdf.image(qrBuffer, 730, 468, {
      fit: [65, 65],
    });

    pdf.fillColor(blue)
      .font("Helvetica-Bold")
      .fontSize(7)
      .text("SCAN TO VERIFY", 713, 537, {
        width: 100,
        align: "center",
      });

    // Finish PDF.

    pdf.end();

  } catch (error) {
    console.error(
      "Download certificate error:",
      error
    );

    if (!res.headersSent) {
      return res.status(error.status || 500).json({
        success: false,
        message:
          error.message || "Unable to generate certificate.",
      });
    }
  }
};

// =====================================================
// PUBLIC CERTIFICATE VERIFICATION
// GET /api/v1/certificates/verify/:certificateId
// =====================================================

export const verifyCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;

    const certificate = await Certificate.findOne({
      certificateId,
    })
      .populate("studentId", "name")
      .populate("eventId", "title date isCompleted");

    if (
      !certificate ||
      !certificate.studentId ||
      !certificate.eventId
    ) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: "This certificate could not be verified.",
      });
    }

    return res.status(200).json({
      success: true,
      valid: true,
      message:
        "This is a genuine KMV EVENTHUB certificate.",

      certificate: {
        certificateId: certificate.certificateId,
        studentName: certificate.studentId.name,
        eventTitle: certificate.eventId.title,
        eventDate: certificate.eventId.date,
        certificateType: certificate.certificateType,
        position: certificate.position,
        issuedAt: certificate.issuedAt,
      },
    });

  } catch (error) {
    console.error(
      "Certificate verification error:",
      error
    );

    return res.status(500).json({
      success: false,
      valid: false,
      message: "Unable to verify this certificate.",
    });
  }
};
