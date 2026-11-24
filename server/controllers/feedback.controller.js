
import mongoose from "mongoose";
import Feedback from "../models/feedback.model.js";
import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";

// =====================================================
// GET LOGGED-IN USER ID
// =====================================================

const getUserId = (req) => {
  return req.user?.id || req.user?.userId || req.user?._id;
};

// =====================================================
// CHECK EVENT FEEDBACK ACCESS
// TEACHER: OWN EVENTS ONLY
// SUPERADMIN: ALL EVENTS
// =====================================================

const canViewEventFeedback = (req, event) => {
  const role = req.user?.role;
  const userId = getUserId(req);

  if (role === "superadmin") {
    return true;
  }

  if (role === "teacher") {
    return (
      userId &&
      event.organizer?.toString() === userId.toString()
    );
  }

  return false;
};

// =====================================================
// SUBMIT EVENT FEEDBACK
// POST /api/v1/feedback/submit
// =====================================================

export const submitFeedback = async (req, res) => {
  try {
    const studentId = getUserId(req);

    // ONLY STUDENTS CAN SUBMIT FEEDBACK
    if (req.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can submit event feedback.",
      });
    }

    const {
      eventId,
      rating,
      organization,
      likedMost,
      suggestions,
    } = req.body;

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Please login to submit feedback.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    // VALIDATE RATING
    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    // VALIDATE ORGANIZATION
    const allowedOrganizations = [
      "Excellent",
      "Good",
      "Average",
      "Poor",
    ];

    if (!allowedOrganizations.includes(organization)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid organization rating.",
      });
    }

    // CHECK EVENT
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // FEEDBACK ONLY FOR COMPLETED EVENTS
    if (event.status !== "approved" || !event.isCompleted) {
      return res.status(400).json({
        success: false,
        message: "Feedback is available only for completed events.",
      });
    }

    // CHECK ACTIVE REGISTRATION
    const registration = await Registration.findOne({
      studentId,
      eventId,
      status: "registered",
    });

    if (!registration) {
      return res.status(403).json({
        success: false,
        message: "Only registered students can submit feedback.",
      });
    }

    // PREVENT DUPLICATE FEEDBACK
    const existingFeedback = await Feedback.findOne({
      studentId,
      eventId,
    });

    if (existingFeedback) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted feedback for this event.",
      });
    }

    // CREATE FEEDBACK
    const feedback = await Feedback.create({
      studentId,
      eventId,
      rating: numericRating,
      organization,
      likedMost: likedMost || "",
      suggestions: suggestions || "",
    });

    return res.status(201).json({
      success: true,
      message: "Thank you! Your feedback has been submitted successfully.",
      feedback,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted feedback for this event.",
      });
    }

    console.error("Submit Feedback Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit feedback.",
      error: error.message,
    });
  }
};

// =====================================================
// GET MY SUBMITTED FEEDBACK
// GET /api/v1/feedback/my
// =====================================================

export const getMyFeedback = async (req, res) => {
  try {
    const studentId = getUserId(req);

    if (req.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can access their submitted feedback.",
      });
    }

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Please login.",
      });
    }

    const feedback = await Feedback.find({ studentId })
      .populate(
        "eventId",
        "title date location banner isCompleted"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: feedback.length,
      feedback,
    });

  } catch (error) {
    console.error("Get My Feedback Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your feedback.",
    });
  }
};

// =====================================================
// GET FEEDBACK FOR AN EVENT
// GET /api/v1/feedback/event/:eventId
// =====================================================

export const getEventFeedback = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // CHECK TEACHER OWNERSHIP OR SUPERADMIN
    if (!canViewEventFeedback(req, event)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this event's feedback.",
      });
    }

    const feedback = await Feedback.find({ eventId })
      .populate("studentId", "name department")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: feedback.length,
      feedback,
    });

  } catch (error) {
    console.error("Get Event Feedback Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event feedback.",
    });
  }
};

// =====================================================
// GET EVENT FEEDBACK ANALYTICS
// GET /api/v1/feedback/analytics/:eventId
// =====================================================

export const getFeedbackAnalytics = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // CHECK TEACHER OWNERSHIP OR SUPERADMIN
    if (!canViewEventFeedback(req, event)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this event's analytics.",
      });
    }

    const analytics = await Feedback.aggregate([
      {
        $match: {
          eventId: new mongoose.Types.ObjectId(eventId),
        },
      },
      {
        $group: {
          _id: null,

          totalFeedback: {
            $sum: 1,
          },

          averageRating: {
            $avg: "$rating",
          },

          fiveStars: {
            $sum: {
              $cond: [{ $eq: ["$rating", 5] }, 1, 0],
            },
          },

          fourStars: {
            $sum: {
              $cond: [{ $eq: ["$rating", 4] }, 1, 0],
            },
          },

          threeStars: {
            $sum: {
              $cond: [{ $eq: ["$rating", 3] }, 1, 0],
            },
          },

          twoStars: {
            $sum: {
              $cond: [{ $eq: ["$rating", 2] }, 1, 0],
            },
          },

          oneStar: {
            $sum: {
              $cond: [{ $eq: ["$rating", 1] }, 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalFeedback: 1,
          averageRating: {
            $round: [
              { $ifNull: ["$averageRating", 0] },
              1,
            ],
          },
          fiveStars: 1,
          fourStars: 1,
          threeStars: 1,
          twoStars: 1,
          oneStar: 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,

      analytics: analytics[0] || {
        totalFeedback: 0,
        averageRating: 0,
        fiveStars: 0,
        fourStars: 0,
        threeStars: 0,
        twoStars: 0,
        oneStar: 0,
      },
    });

  } catch (error) {
    console.error("Feedback Analytics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to calculate feedback analytics.",
    });
  }
};
