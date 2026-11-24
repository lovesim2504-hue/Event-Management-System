
import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    // STUDENT WHO SUBMITTED FEEDBACK
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // EVENT FOR WHICH FEEDBACK IS SUBMITTED
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    // OVERALL EVENT RATING
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    // EVENT ORGANIZATION RATING
    organization: {
      type: String,
      enum: ["Excellent", "Good", "Average", "Poor"],
      required: true,
    },

    // WHAT THE STUDENT LIKED
    likedMost: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // STUDENT SUGGESTIONS
    suggestions: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// ONE FEEDBACK PER STUDENT FOR EACH EVENT
feedbackSchema.index(
  {
    studentId: 1,
    eventId: 1,
  },
  {
    unique: true,
  }
);

const Feedback = mongoose.model("Feedback", feedbackSchema);

export default Feedback;
