
import Event from "../models/event.model.js";
import User from "../models/user.model.js";
import Notification from "../models/notification.model.js";
import cloudinary from "../config/cloudinary.js";

// =====================================================
// DATE HELPERS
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
// NOTIFY DEPARTMENT HODS
// =====================================================

const notifyDepartmentHODs = async (event, teacher) => {
  try {
    const hods = await User.find({
      role: "hod",
      department: teacher.department,
    }).select("_id");

    if (!hods.length) {
      console.log(
        `No HOD found for department: ${teacher.department}`
      );
      return;
    }

    const notifications = hods.map((hod) => ({
      recipient: hod._id,
      sender: teacher._id,
      title: "New Event Awaiting Approval",
      message: `${teacher.name} has submitted "${event.title}" for approval in the ${teacher.department} department.`,
      type: "event_submitted",
      relatedEvent: event._id,
      isRead: false,
    }));

    await Notification.insertMany(notifications);

    console.log(
      `${notifications.length} HOD notification(s) created for event: ${event.title}`
    );
  } catch (error) {
    // Do not undo a successfully created event if notification
    // creation encounters an independent error.
    console.error(
      "DEPARTMENT HOD NOTIFICATION ERROR:",
      error.message
    );
  }
};

// =====================================================
// CREATE EVENT
// =====================================================

export const createEvent = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User not found.",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const {
      title,
      description,
      category,
      date,
      time,
      location,
      capacity,
      eventLevel,
      inChargeHODs,
    } = req.body;

    // Required fields validation
    if (
      !title ||
      !description ||
      !category ||
      !date ||
      !time ||
      !location ||
      !capacity
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required event fields.",
      });
    }

    // Banner validation
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Event banner is required.",
      });
    }

    // =================================================
    // TEACHER EVENT
    // =================================================

    if (user.role === "teacher") {
      if (user.status !== "approved") {
        return res.status(403).json({
          success: false,
          message:
            "Your teacher account is not approved yet. You cannot create events.",
        });
      }

      if (eventLevel && eventLevel !== "department") {
        return res.status(403).json({
          success: false,
          message:
            "Teachers can only create department-level events.",
        });
      }

      if (!user.department) {
        return res.status(400).json({
          success: false,
          message:
            "Your department is not assigned. Please contact the administrator.",
        });
      }

      const event = await Event.create({
        title,
        description,
        category,
        date,
        time,
        location,
        capacity: Number(capacity),
        organizer: user._id,
        department: user.department,
        eventLevel: "department",
        inChargeHODs: [],
        status: "pending",
        banner: req.file.path,
      });

      // Notify all HODs belonging to this department
      await notifyDepartmentHODs(event, user);

      return res.status(201).json({
        success: true,
        message:
          "Department-level event created successfully and sent for HOD approval.",
        event,
      });
    }

    // =================================================
    // SUPER ADMIN EVENT
    // =================================================

    if (user.role === "superadmin") {
      if (eventLevel && eventLevel !== "college") {
        return res.status(403).json({
          success: false,
          message:
            "Super Admin can only create college-level events.",
        });
      }

      let hodIds = [];

      if (inChargeHODs) {
        try {
          hodIds =
            typeof inChargeHODs === "string"
              ? JSON.parse(inChargeHODs)
              : inChargeHODs;
        } catch (error) {
          return res.status(400).json({
            success: false,
            message: "Invalid HOD selection data.",
          });
        }
      }

      if (!Array.isArray(hodIds)) {
        hodIds = [hodIds];
      }

      hodIds = hodIds.filter(
        (id) => id !== null && id !== undefined && id !== ""
      );

      if (hodIds.length === 0) {
        return res.status(400).json({
          success: false,
          message:
            "Please assign at least one HOD as event in-charge.",
        });
      }

      // Remove duplicate HOD IDs
      hodIds = [
        ...new Set(hodIds.map((id) => id.toString())),
      ];

      if (hodIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one HOD.",
        });
      }

      // Validate HOD accounts
      const validHODs = await User.find({
        _id: { $in: hodIds },
        role: "hod",
      }).select("_id name email department");

      if (validHODs.length !== hodIds.length) {
        return res.status(400).json({
          success: false,
          message:
            "One or more selected users are not valid HODs.",
        });
      }

      const event = await Event.create({
        title,
        description,
        category,
        date,
        time,
        location,
        capacity: Number(capacity),
        organizer: user._id,
        eventLevel: "college",
        inChargeHODs: hodIds,
        status: "approved",
        banner: req.file.path,
      });

      await event.populate({
        path: "inChargeHODs",
        select: "name email department",
      });

      return res.status(201).json({
        success: true,
        message: `College-level event created successfully and ${hodIds.length} HOD${
          hodIds.length !== 1 ? "s" : ""
        } have been assigned as in-charge.`,
        event,
      });
    }

    return res.status(403).json({
      success: false,
      message: "You are not authorized to create events.",
    });
  } catch (error) {
    console.error("CREATE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating event.",
      error: error.message,
    });
  }
};

// =====================================================
// GET ALL EVENTS
// =====================================================

export const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .populate(
        "organizer",
        "name email role department teacherId"
      )
      .populate(
        "inChargeHODs",
        "name email department"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("GET ALL EVENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching events.",
      error: error.message,
    });
  }
};

// =====================================================
// GET TEACHER EVENTS
// =====================================================

export const getTeacherEvents = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can access their events.",
      });
    }

    const events = await Event.find({
      organizer: user._id,
    })
      .populate(
        "organizer",
        "name email role department teacherId"
      )
      .populate(
        "inChargeHODs",
        "name email department"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("GET TEACHER EVENTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching teacher events.",
      error: error.message,
    });
  }
};

// =====================================================
// GET SINGLE EVENT
// =====================================================

export const getSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await Event.findById(id)
      .populate(
        "organizer",
        "name email role department teacherId"
      )
      .populate(
        "inChargeHODs",
        "name email department"
      );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("GET SINGLE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching event.",
      error: error.message,
    });
  }
};

// =====================================================
// UPDATE EVENT
// =====================================================

export const updateEvent = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const { id } = req.params;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can update events.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (
      event.organizer.toString() !== user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own events.",
      });
    }

    const {
      title,
      description,
      category,
      date,
      time,
      location,
      capacity,
    } = req.body;

    if (title !== undefined) event.title = title;
    if (description !== undefined)
      event.description = description;
    if (category !== undefined) event.category = category;
    if (date !== undefined) event.date = date;
    if (time !== undefined) event.time = time;
    if (location !== undefined) event.location = location;
    if (capacity !== undefined)
      event.capacity = Number(capacity);

    if (req.file) {
      event.banner = req.file.path;
    }

    await event.save();

    await event.populate({
      path: "inChargeHODs",
      select: "name email department",
    });

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
      event,
    });
  } catch (error) {
    console.error("UPDATE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating event.",
      error: error.message,
    });
  }
};

// =====================================================
// DELETE EVENT
// =====================================================

export const deleteEvent = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const { id } = req.params;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can delete events.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (
      event.organizer.toString() !== user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own events.",
      });
    }

    // Delete banner from Cloudinary
    if (event.banner) {
      try {
        const bannerUrl = event.banner;
        const uploadIndex = bannerUrl.indexOf("/upload/");

        if (uploadIndex !== -1) {
          let publicId = bannerUrl.substring(
            uploadIndex + 8
          );

          // Remove Cloudinary version
          publicId = publicId.replace(/^v\d+\//, "");

          // Remove file extension
          publicId = publicId.replace(/\.[^/.]+$/, "");

          await cloudinary.uploader.destroy(publicId);
        }
      } catch (cloudinaryError) {
        console.error(
          "CLOUDINARY DELETE ERROR:",
          cloudinaryError.message
        );
      }
    }

    await Event.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE EVENT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting event.",
      error: error.message,
    });
  }
};

// =====================================================
// MARK EVENT AS COMPLETED
// =====================================================
// Only the teacher who created the event can complete it.
// The event must be approved and its scheduled date must
// have passed in Indian Standard Time.
// =====================================================

export const markEventCompleted = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can complete events.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // Only the event owner can mark it completed
    if (
      event.organizer.toString() !== user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You can only complete events created by you.",
      });
    }

    // Event must be approved
    if (event.status !== "approved") {
      return res.status(400).json({
        success: false,
        message:
          "Only approved events can be marked as completed.",
      });
    }

    // Prevent completing an event before its scheduled date
    if (!hasEventDatePassed(event.date)) {
      return res.status(400).json({
        success: false,
        message:
          "You can mark this event as completed only after its scheduled date has passed.",
      });
    }

    // Prevent duplicate completion
    if (event.isCompleted) {
      return res.status(400).json({
        success: false,
        message: "This event has already been completed.",
        event,
      });
    }

    event.isCompleted = true;
    event.completedAt = new Date();

    // Save through the document so model validation runs
    await event.save();

    return res.status(200).json({
      success: true,
      message:
        "Event marked as completed successfully. You can now enter event results.",
      event,
    });
  } catch (error) {
    console.error("MARK EVENT COMPLETED ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while completing the event.",
      error: error.message,
    });
  }
};
