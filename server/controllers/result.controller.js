
import mongoose from "mongoose";

import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import Attendance from "../models/attendance.model.js";
import EventResult from "../models/eventResult.model.js";

// =====================================================
// HELPER FUNCTIONS
// =====================================================

const getUserId = (req) => {
  return (
    req.user?._id ||
    req.user?.id ||
    req.user?.userId
  );
};

const isValidId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// =====================================================
// VERIFY TEACHER AND EVENT
// =====================================================

const verifyTeacherEvent = async (req, eventId) => {
  const teacherId = getUserId(req);

  if (req.user?.role !== "teacher") {
    return {
      error: "Only teachers can manage event results.",
      status: 403,
    };
  }

  if (!teacherId || !isValidId(teacherId)) {
    return {
      error: "Invalid teacher information.",
      status: 401,
    };
  }

  if (!isValidId(eventId)) {
    return {
      error: "Invalid event ID.",
      status: 400,
    };
  }

  const event = await Event.findById(eventId);

  if (!event) {
    return {
      error: "Event not found.",
      status: 404,
    };
  }

  if (String(event.organizer) !== String(teacherId)) {
    return {
      error: "You are not authorized to manage this event.",
      status: 403,
    };
  }

  if (event.status !== "approved") {
    return {
      error: "Only approved events can have results.",
      status: 400,
    };
  }

  if (!event.isCompleted) {
    return {
      error: "Please mark the event as completed first.",
      status: 400,
    };
  }

  return { event };
};

// =====================================================
// GET ELIGIBLE STUDENTS
// =====================================================

export const getEligibleStudents = async (req, res) => {
  try {
    const { eventId } = req.params;

    const verification = await verifyTeacherEvent(
      req,
      eventId
    );

    if (verification.error) {
      return res.status(verification.status).json({
        success: false,
        message: verification.error,
      });
    }

    // Get registered students
    const registrations = await Registration.find({
      eventId,
      status: "registered",
    }).populate(
      "studentId",
      "name email studentId department"
    );

    // Get students marked present
    const attendanceRecords = await Attendance.find({
      eventId,
      status: "present",
    });

    const presentStudentIds = new Set(
      attendanceRecords.map((record) =>
        String(record.studentId)
      )
    );

    // Get existing results
    const existingResults = await EventResult.find({
      eventId,
    });

    const resultMap = new Map();

    existingResults.forEach((result) => {
      resultMap.set(
        String(result.studentId),
        result
      );
    });

    // Only registered and present students are eligible
    const students = registrations
      .filter((registration) => {
        const student = registration.studentId;

        return (
          student &&
          presentStudentIds.has(String(student._id))
        );
      })
      .map((registration) => {
        const student = registration.studentId;

        const result = resultMap.get(
          String(student._id)
        );

        return {
          student,
          result: result || null,
          certificateType: result
            ? "achievement"
            : "participation",
        };
      });

    return res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    console.error("GET ELIGIBLE STUDENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch eligible students.",
      error: error.message,
    });
  }
};

// =====================================================
// ASSIGN OR UPDATE STUDENT RESULT
// =====================================================

export const assignStudentResult = async (req, res) => {
  try {
    const { eventId } = req.params;

    const {
      studentId,
      position,
      score,
      remarks,
    } = req.body;

    const verification = await verifyTeacherEvent(
      req,
      eventId
    );

    if (verification.error) {
      return res.status(verification.status).json({
        success: false,
        message: verification.error,
      });
    }

    if (!studentId || !isValidId(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Valid student ID is required.",
      });
    }

    const allowedPositions = [
      "first",
      "second",
      "third",
    ];

    if (!allowedPositions.includes(position)) {
      return res.status(400).json({
        success: false,
        message: "Position must be first, second or third.",
      });
    }

    if (
      score !== undefined &&
      score !== null &&
      (
        score === "" ||
        !Number.isFinite(Number(score)) ||
        Number(score) < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Score must be a valid non-negative number.",
      });
    }

    // Check active registration
    const registration = await Registration.findOne({
      eventId,
      studentId,
      status: "registered",
    });

    if (!registration) {
      return res.status(400).json({
        success: false,
        message: "Student is not registered for this event.",
      });
    }

    // Check attendance
    const attendance = await Attendance.findOne({
      eventId,
      studentId,
      status: "present",
    });

    if (!attendance) {
      return res.status(400).json({
        success: false,
        message: "Only students marked present are eligible.",
      });
    }

    // Check whether another student already has this position
    const occupiedPosition = await EventResult.findOne({
      eventId,
      position,
      studentId: { $ne: studentId },
    });

    if (occupiedPosition) {
      return res.status(409).json({
        success: false,
        message: `The ${position} position is already assigned to another student.`,
      });
    }

    const existingResult = await EventResult.findOne({
      eventId,
      studentId,
    });

    const resultData = {
      eventId,
      studentId,
      position,
      score:
        score === undefined || score === null || score === ""
          ? null
          : Number(score),
      remarks: remarks || "",
      enteredBy: getUserId(req),
    };

    let result;

    if (existingResult) {
      result = await EventResult.findByIdAndUpdate(
        existingResult._id,
        { $set: resultData },
        {
          new: true,
          runValidators: true,
        }
      );
    } else {
      result = await EventResult.create(resultData);
    }

    return res.status(200).json({
      success: true,
      message: "Student result saved successfully.",
      result,
    });
  } catch (error) {
    console.error("ASSIGN RESULT ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This position or student result is already assigned.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to save student result.",
      error: error.message,
    });
  }
};

// =====================================================
// REMOVE STUDENT RESULT
// =====================================================

export const removeStudentResult = async (req, res) => {
  try {
    const { eventId, studentId } = req.params;

    const verification = await verifyTeacherEvent(
      req,
      eventId
    );

    if (verification.error) {
      return res.status(verification.status).json({
        success: false,
        message: verification.error,
      });
    }

    if (!isValidId(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const result = await EventResult.findOneAndDelete({
      eventId,
      studentId,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Student result not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student result removed successfully.",
    });
  } catch (error) {
    console.error("REMOVE RESULT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove student result.",
      error: error.message,
    });
  }
};
