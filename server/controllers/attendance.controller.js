import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import Attendance from "../models/attendance.model.js";
import User from "../models/user.model.js";

// =====================================================
// GET APPROVED TEACHER
// =====================================================
const getApprovedTeacher = async (req) => {
  const teacherId =
    req.user?._id ||
    req.user?.id ||
    req.user?.userId;

  if (!teacherId) {
    const error = new Error("Authentication required.");
    error.status = 401;
    throw error;
  }

  const teacher = await User.findById(teacherId);

  if (!teacher || teacher.role !== "teacher") {
    const error = new Error("Only teachers can manage attendance.");
    error.status = 403;
    throw error;
  }

  if (String(teacher.status).toLowerCase() !== "approved") {
    const error = new Error("Your teacher account is not approved.");
    error.status = 403;
    throw error;
  }

  return teacher;
};

// =====================================================
// GET TEACHER'S DEPARTMENT EVENTS
// GET /api/v1/attendance/teacher/events
// =====================================================
export const getTeacherAttendanceEvents = async (req, res) => {
  try {
    const teacher = await getApprovedTeacher(req);

    const events = await Event.find({
      organizer: teacher._id,
      eventLevel: "department",
    })
      .select("title date time status eventLevel department")
      .sort({ date: -1 });

    return res.status(200).json({
      success: true,
      events,
    });
  } catch (error) {
    console.error("Get teacher attendance events error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load attendance events.",
    });
  }
};

// =====================================================
// GET EVENT PARTICIPANTS AND ATTENDANCE
// GET /api/v1/attendance/events/:eventId
// =====================================================
export const getEventAttendance = async (req, res) => {
  try {
    const teacher = await getApprovedTeacher(req);
    const { eventId } = req.params;

    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required.",
      });
    }

    const event = await Event.findOne({
      _id: eventId,
      organizer: teacher._id,
      eventLevel: "department",
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found or access denied.",
      });
    }

    const registrations = await Registration.find({
      eventId: event._id,
      status: "registered",
    }).populate(
      "studentId",
      "name email studentId department"
    );

    const attendanceRecords = await Attendance.find({
      eventId: event._id,
    });

    const attendanceByStudent = new Map(
      attendanceRecords.map((record) => [
        String(record.studentId),
        record,
      ])
    );

    const participants = registrations
      .filter((registration) => registration.studentId)
      .map((registration) => {
        const student = registration.studentId;
        const attendance = attendanceByStudent.get(
          String(student._id)
        );

        return {
          registrationId: registration._id,
          student,
          attendanceStatus: attendance ? "present" : "absent",
          markedAt: attendance?.markedAt || null,
        };
      });

    const presentCount = participants.filter(
      (participant) => participant.attendanceStatus === "present"
    ).length;

    return res.status(200).json({
      success: true,
      event,
      participants,
      count: participants.length,
      presentCount,
    });
  } catch (error) {
    console.error("Get event attendance error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load event attendance.",
    });
  }
};

// =====================================================
// MARK ATTENDANCE USING REGISTRATION QR
// POST /api/v1/attendance/scan
// =====================================================
export const markAttendanceByQR = async (req, res) => {
  try {
    const teacher = await getApprovedTeacher(req);
    const { eventId, qrData } = req.body;

    if (!eventId || !qrData) {
      return res.status(400).json({
        success: false,
        message: "Event ID and QR code data are required.",
      });
    }

    const event = await Event.findOne({
      _id: eventId,
      organizer: teacher._id,
      eventLevel: "department",
      status: "approved",
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Approved event not found or access denied.",
      });
    }

    // Decode the JSON text stored inside the registration QR.
    let qr;

    try {
      qr = typeof qrData === "string"
        ? JSON.parse(qrData)
        : qrData;
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid QR code format.",
      });
    }

    if (
      !qr ||
      qr.type !== "EVENT_REGISTRATION" ||
      !qr.registrationId ||
      !qr.userId ||
      !qr.eventId
    ) {
      return res.status(400).json({
        success: false,
        message: "This is not a valid EVENTHUB registration QR code.",
      });
    }

    if (String(qr.eventId) !== String(event._id)) {
      return res.status(400).json({
        success: false,
        message: "This QR code belongs to a different event.",
      });
    }

    // Verify that the student has an active registration.
    const registration = await Registration.findOne({
      _id: qr.registrationId,
      eventId: event._id,
      studentId: qr.userId,
      status: "registered",
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Active registration for this student was not found.",
      });
    }

    // The database unique index also prevents duplicate attendance.
    const existingAttendance = await Attendance.findOne({
      eventId: event._id,
      studentId: registration.studentId,
    });

    if (existingAttendance) {
      return res.status(409).json({
        success: false,
        message: "Attendance has already been marked for this student.",
      });
    }

    const attendance = await Attendance.create({
      eventId: event._id,
      studentId: registration.studentId,
      registrationId: registration._id,
      markedBy: teacher._id,
      status: "present",
      markedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Attendance marked successfully!",
      attendance,
    });
  } catch (error) {
    console.error("QR attendance error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Attendance has already been marked.",
      });
    }

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to mark attendance.",
    });
  }
};  