
import Registration from "../models/registration.model.js";
import Event from "../models/event.model.js";
import QRCode from "qrcode";

// =====================================================
// EVENT FIELDS TO POPULATE
// =====================================================

const EVENT_POPULATE_FIELDS =
  "title description category date time location capacity status banner eventLevel department";

// =====================================================
// STUDENT FIELDS TO POPULATE
// =====================================================

const STUDENT_POPULATE_FIELDS =
  "name email studentId institutionName department role";

// =====================================================
// HELPER: CHECK WHETHER EVENT REGISTRATION IS CLOSED
// =====================================================

const isRegistrationClosed = (event) => {
  const status = String(event?.status || "")
    .trim()
    .toLowerCase();

  // Only approved events can accept registrations
  if (status !== "approved") {
    return true;
  }

  // Prevent registration for past events
  if (event.date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const eventDate = new Date(event.date);
    eventDate.setHours(0, 0, 0, 0);

    if (eventDate < today) {
      return true;
    }
  }

  return false;
};

// =====================================================
// HELPER: REGISTRATION CLOSED MESSAGE
// =====================================================

const getRegistrationClosedMessage = (event) => {
  const status = String(event?.status || "")
    .trim()
    .toLowerCase();

  if (status === "closed") {
    return "This event is closed. Registrations are no longer available.";
  }

  if (status === "completed") {
    return "This event has been completed. Registrations are closed.";
  }

  if (status === "rejected") {
    return "This event is not approved for registration.";
  }

  if (status !== "approved") {
    return "This event is not available for registration.";
  }

  return "This event has already ended. Registrations are closed.";
};

// =====================================================
// REGISTER FOR EVENT
// =====================================================

export const registerForEvent = async (req, res) => {
  try {
    const studentId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId;

    const { eventId } = req.body;

    console.log("Logged in user:", req.user);
    console.log("Student ID:", studentId);
    console.log("Event ID:", eventId);

    // CHECK STUDENT ID
    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found. Please login again.",
      });
    }

    // CHECK EVENT ID
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required.",
      });
    }

    // FIND EVENT
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // CHECK EVENT REGISTRATION STATUS
    if (isRegistrationClosed(event)) {
      return res.status(400).json({
        success: false,
        message: getRegistrationClosedMessage(event),
        registrationClosed: true,
      });
    }

    // CHECK EXISTING REGISTRATION
    const existingRegistration =
      await Registration.findOne({
        studentId,
        eventId,
      });

    if (existingRegistration) {
      await existingRegistration.populate([
        {
          path: "studentId",
          select: STUDENT_POPULATE_FIELDS,
        },
        {
          path: "eventId",
          select: EVENT_POPULATE_FIELDS,
        },
      ]);

      return res.status(409).json({
        success: false,
        message: "You are already registered for this event.",
        registration: existingRegistration,
      });
    }

    // CHECK EVENT CAPACITY
    if (event.capacity && event.capacity > 0) {
      const registrationCount =
        await Registration.countDocuments({
          eventId,
          status: "registered",
        });

      if (registrationCount >= event.capacity) {
        return res.status(400).json({
          success: false,
          message: "Event registration is full.",
          registrationClosed: true,
        });
      }
    }

    // CREATE REGISTRATION
    const registration = await Registration.create({
      studentId,
      eventId,
      status: "registered",
    });

    // CREATE QR CODE
    const qrData = JSON.stringify({
      type: "EVENT_REGISTRATION",
      registrationId: registration._id.toString(),
      userId: studentId.toString(),
      eventId: eventId.toString(),
      eventTitle: event.title,
    });

    const qrCode = await QRCode.toDataURL(qrData);

    // SAVE QR CODE
    registration.qrCode = qrCode;

    await registration.save();

    // POPULATE STUDENT + EVENT DATA
    await registration.populate([
      {
        path: "studentId",
        select: STUDENT_POPULATE_FIELDS,
      },
      {
        path: "eventId",
        select: EVENT_POPULATE_FIELDS,
      },
    ]);

    // FINAL RESPONSE
    return res.status(201).json({
      success: true,
      message: "Successfully registered for the event.",
      registration: {
        _id: registration._id,
        student: registration.studentId,
        event: registration.eventId,
        status: registration.status,
        qrCode: registration.qrCode,
        createdAt: registration.createdAt,
      },
    });

  } catch (error) {
    console.error("REGISTER EVENT ERROR:", error);

    // DUPLICATE KEY PROTECTION
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You are already registered for this event.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while registering for event.",
      error: error.message,
    });
  }
};

// =====================================================
// GET MY REGISTERED EVENTS
// =====================================================

export const getMyRegistrations = async (req, res) => {
  try {
    const studentId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId;

    // CHECK STUDENT ID
    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found. Please login again.",
      });
    }

    // GET REGISTRATIONS
    // Existing registrations remain visible even if event is closed.
    const registrations = await Registration.find({
      studentId,
      status: "registered",
    })
      .populate({
        path: "studentId",
        select: STUDENT_POPULATE_FIELDS,
      })
      .populate({
        path: "eventId",
        select: EVENT_POPULATE_FIELDS,
      })
      .sort({
        createdAt: -1,
      });

    // RESPONSE
    return res.status(200).json({
      success: true,
      count: registrations.length,
      registrations,
    });

  } catch (error) {
    console.error("GET MY REGISTRATIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching registrations.",
      error: error.message,
    });
  }
};

// =====================================================
// GET PARTICIPANTS OF TEACHER'S EVENT
// =====================================================

export const getEventParticipants = async (req, res) => {
  try {
    // GET LOGGED-IN TEACHER ID
    const teacherId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId;

    const { eventId } = req.params;

    console.log("Teacher ID:", teacherId);
    console.log("Event ID:", eventId);

    // CHECK TEACHER ID
    if (!teacherId) {
      return res.status(401).json({
        success: false,
        message: "User ID not found. Please login again.",
      });
    }

    // CHECK EVENT ID
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required.",
      });
    }

    // FIND EVENT
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // CHECK EVENT OWNER
    if (
      !event.organizer ||
      event.organizer.toString() !== teacherId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You are not authorized to view participants of this event.",
      });
    }

    // GET REGISTERED STUDENTS
    // Do not delete existing registrations when event is closed.
    const registrations = await Registration.find({
      eventId,
      status: "registered",
    })
      .populate({
        path: "studentId",
        select: STUDENT_POPULATE_FIELDS,
      })
      .sort({
        createdAt: -1,
      });

    // RESPONSE
    return res.status(200).json({
      success: true,

      // EVENT INFORMATION
      event: {
        _id: event._id,
        title: event.title,
        category: event.category,
        date: event.date,
        time: event.time,
        location: event.location,
        capacity: event.capacity,
        banner: event.banner,
        status: event.status,

        // EVENT LEVEL INFORMATION
        eventLevel: event.eventLevel,
        department: event.department,
      },

      // PARTICIPANT COUNT
      count: registrations.length,

      // PARTICIPANTS
      participants: registrations.map((registration) => ({
        registrationId: registration._id,
        student: registration.studentId,
        status: registration.status,
        qrCode: registration.qrCode,
        registeredAt: registration.createdAt,
      })),
    });

  } catch (error) {
    console.error("GET EVENT PARTICIPANTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching event participants.",
      error: error.message,
    });
  }
};
