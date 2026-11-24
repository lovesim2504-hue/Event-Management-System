
import User from "../models/user.model.js";
import Event from "../models/event.model.js";
import Notification from "../models/notification.model.js";

// =========================================================
// HELPER: GET LOGGED-IN HOD
// =========================================================

const getLoggedInHOD = async (req) => {
  const userId =
    req.user?.id ||
    req.user?._id ||
    req.user?.userId;

  if (!userId) {
    return {
      error: {
        status: 401,
        message: "User information not found in token",
      },
    };
  }

  const hod = await User.findById(userId).select(
    "name email role department institutionName institutionCode hodId signatureUrl signaturePublicId"
  );

  if (!hod) {
    return {
      error: {
        status: 404,
        message: "HOD not found",
      },
    };
  }

  if (hod.role !== "hod") {
    return {
      error: {
        status: 403,
        message: "Only HOD can access this resource",
      },
    };
  }

  if (!hod.department?.trim()) {
    return {
      error: {
        status: 400,
        message: "HOD department is not assigned",
      },
    };
  }

  return {
    hod,
    department: hod.department.trim(),
  };
};

// =========================================================
// HELPER: CREATE EVENT DECISION NOTIFICATION
// =========================================================

const notifyTeacherAboutEventDecision = async ({
  hod,
  event,
  status,
  reason = "",
}) => {
  try {
    const teacherId =
      event.organizer?._id || event.organizer;

    if (!teacherId) {
      console.error(
        "NOTIFICATION ERROR: Event organizer not found."
      );
      return;
    }

    const isApproved = status === "approved";

    const title = isApproved
      ? "Event Approved"
      : "Event Rejected";

    let message = isApproved
      ? `Your event "${event.title}" has been approved by ${hod.name}, HOD of ${hod.department}.`
      : `Your event "${event.title}" has been rejected by ${hod.name}, HOD of ${hod.department}.`;

    if (!isApproved && reason) {
      message += ` Reason: ${reason}`;
    }

    await Notification.create({
      recipient: teacherId,
      sender: hod._id,
      title,
      message,
      type: isApproved
        ? "event_approved"
        : "event_rejected",
      relatedEvent: event._id,
      isRead: false,
    });

    console.log(
      `${title} notification created for teacher: ${teacherId}`
    );
  } catch (error) {
    console.error(
      "EVENT DECISION NOTIFICATION ERROR:",
      error.message
    );
  }
};

// =========================================================
// GET HOD DASHBOARD
// =========================================================

export const getHODDashboard = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { hod, department } = result;

    // -----------------------------------------------------
    // TEACHERS
    // -----------------------------------------------------

    const teachers = await User.find({
      role: "teacher",
      department: department,
    })
      .select(
        "name email department teacherId status institutionName institutionCode createdAt"
      )
      .sort({ createdAt: -1 });

    // -----------------------------------------------------
    // STUDENTS
    // -----------------------------------------------------

    const students = await User.find({
      role: "student",
      department: department,
    })
      .select(
        "name email department studentId status institutionName institutionCode createdAt"
      )
      .sort({ createdAt: -1 });

    // -----------------------------------------------------
    // EVENTS
    // -----------------------------------------------------

    const teacherIds = teachers.map(
      (teacher) => teacher._id
    );

    const events = await Event.find({
      organizer: {
        $in: teacherIds,
      },
    })
      .populate(
        "organizer",
        "name email teacherId department"
      )
      .sort({ createdAt: -1 });

    // -----------------------------------------------------
    // TEACHER STATISTICS
    // -----------------------------------------------------

    const teacherStatistics = {
      total: teachers.length,

      pending: teachers.filter(
        (teacher) => teacher.status === "pending"
      ).length,

      approved: teachers.filter(
        (teacher) => teacher.status === "approved"
      ).length,

      rejected: teachers.filter(
        (teacher) => teacher.status === "rejected"
      ).length,
    };

    // -----------------------------------------------------
    // STUDENT STATISTICS
    // -----------------------------------------------------

    const studentStatistics = {
      total: students.length,

      pending: students.filter(
        (student) => student.status === "pending"
      ).length,

      approved: students.filter(
        (student) => student.status === "approved"
      ).length,

      rejected: students.filter(
        (student) => student.status === "rejected"
      ).length,
    };

    // -----------------------------------------------------
    // EVENT STATISTICS
    // -----------------------------------------------------

    const eventStatistics = {
      total: events.length,

      pending: events.filter(
        (event) => event.status === "pending"
      ).length,

      approved: events.filter(
        (event) => event.status === "approved"
      ).length,

      rejected: events.filter(
        (event) => event.status === "rejected"
      ).length,
    };

    // -----------------------------------------------------
    // RESPONSE
    // -----------------------------------------------------

    return res.status(200).json({
      success: true,
      message: "HOD dashboard fetched successfully",

      hod: {
        id: hod._id,
        name: hod.name,
        email: hod.email,
        role: hod.role,
        department: hod.department,
        hodId: hod.hodId,
        institutionName: hod.institutionName,
        institutionCode: hod.institutionCode,

        // DIGITAL SIGNATURE
        signatureUrl: hod.signatureUrl || "",
      },

      statistics: {
        teachers: teacherStatistics,
        students: studentStatistics,
        events: eventStatistics,
      },

      data: {
        teachers,
        students,
        events,
      },
    });
  } catch (error) {
    console.error(
      "GET HOD DASHBOARD ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to load HOD dashboard",
      error: error.message,
    });
  }
};

// =========================================================
// GET PENDING TEACHERS
// =========================================================

export const getPendingTeachers = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { department } = result;

    const teachers = await User.find({
      role: "teacher",
      department: department,
      status: "pending",
    })
      .select(
        "name email department teacherId status institutionName institutionCode createdAt"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Pending teachers fetched successfully",
      count: teachers.length,
      teachers,
    });
  } catch (error) {
    console.error(
      "GET PENDING TEACHERS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending teachers",
      error: error.message,
    });
  }
};

// =========================================================
// GET ALL TEACHERS
// =========================================================

export const getAllTeachers = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { department } = result;

    const teachers = await User.find({
      role: "teacher",
      department: department,
    })
      .select(
        "name email department teacherId status institutionName institutionCode createdAt"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Teachers fetched successfully",
      count: teachers.length,
      teachers,
    });
  } catch (error) {
    console.error(
      "GET ALL TEACHERS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teachers",
      error: error.message,
    });
  }
};

// =========================================================
// APPROVE TEACHER
// =========================================================

export const approveTeacher = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { department } = result;

    const teacher = await User.findOne({
      _id: req.params.id,
      role: "teacher",
      department: department,
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher not found in your department",
      });
    }

    if (teacher.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "Teacher is already approved",
      });
    }

    teacher.status = "approved";

    await teacher.save();

    return res.status(200).json({
      success: true,
      message: "Teacher approved successfully",
      teacher,
    });
  } catch (error) {
    console.error("APPROVE TEACHER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to approve teacher",
      error: error.message,
    });
  }
};

// =========================================================
// REJECT TEACHER
// =========================================================

export const rejectTeacher = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { department } = result;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required.",
      });
    }

    const teacher = await User.findOne({
      _id: req.params.id,
      role: "teacher",
      department: department,
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher not found in your department",
      });
    }

    if (teacher.status === "rejected") {
      return res.status(400).json({
        success: false,
        message: "Teacher is already rejected",
      });
    }

    teacher.status = "rejected";
    teacher.rejectionReason = reason.trim();

    await teacher.save();

    return res.status(200).json({
      success: true,
      message: "Teacher rejected successfully",
      teacher,
    });
  } catch (error) {
    console.error("REJECT TEACHER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject teacher",
      error: error.message,
    });
  }
};

// =========================================================
// GET PENDING EVENTS
// =========================================================

export const getPendingEvents = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { department } = result;

    const teachers = await User.find({
      role: "teacher",
      department: department,
    }).select("_id");

    const teacherIds = teachers.map(
      (teacher) => teacher._id
    );

    const events = await Event.find({
      organizer: {
        $in: teacherIds,
      },
      status: "pending",
    })
      .populate(
        "organizer",
        "name email teacherId department"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Pending events fetched successfully",
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("GET PENDING EVENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending events",
      error: error.message,
    });
  }
};

// =========================================================
// GET ALL EVENTS
// =========================================================

export const getAllEvents = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { department } = result;

    const teachers = await User.find({
      role: "teacher",
      department: department,
    }).select("_id");

    const teacherIds = teachers.map(
      (teacher) => teacher._id
    );

    const events = await Event.find({
      organizer: {
        $in: teacherIds,
      },
    })
      .populate(
        "organizer",
        "name email teacherId department"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Events fetched successfully",
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("GET ALL EVENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events",
      error: error.message,
    });
  }
};

// =========================================================
// APPROVE EVENT
// =========================================================

export const approveEvent = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { hod, department } = result;

    const teachers = await User.find({
      role: "teacher",
      department: department,
    }).select("_id");

    const teacherIds = teachers.map(
      (teacher) => teacher._id
    );

    const event = await Event.findOne({
      _id: req.params.id,
      organizer: {
        $in: teacherIds,
      },
    }).populate(
      "organizer",
      "name email teacherId department"
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found in your department",
      });
    }

    if (event.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "Event is already approved",
      });
    }

    event.status = "approved";

    await event.save();

    await notifyTeacherAboutEventDecision({
      hod,
      event,
      status: "approved",
    });

    return res.status(200).json({
      success: true,
      message: "Event approved successfully",
      event,
    });
  } catch (error) {
    console.error("APPROVE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to approve event",
      error: error.message,
    });
  }
};

// =========================================================
// REJECT EVENT
// =========================================================

export const rejectEvent = async (req, res) => {
  try {
    const result = await getLoggedInHOD(req);

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    const { hod, department } = result;

    const reason = req.body?.reason?.trim() || "";

    const teachers = await User.find({
      role: "teacher",
      department: department,
    }).select("_id");

    const teacherIds = teachers.map(
      (teacher) => teacher._id
    );

    const event = await Event.findOne({
      _id: req.params.id,
      organizer: {
        $in: teacherIds,
      },
    }).populate(
      "organizer",
      "name email teacherId department"
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found in your department",
      });
    }

    if (event.status === "rejected") {
      return res.status(400).json({
        success: false,
        message: "Event is already rejected",
      });
    }

    event.status = "rejected";

    await event.save();

    await notifyTeacherAboutEventDecision({
      hod,
      event,
      status: "rejected",
      reason,
    });

    return res.status(200).json({
      success: true,
      message: "Event rejected successfully",
      event,
    });
  } catch (error) {
    console.error("REJECT EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject event",
      error: error.message,
    });
  }
};
