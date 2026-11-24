
import mongoose from "mongoose";

const eventResultSchema = new mongoose.Schema(
  {
    // EVENT REFERENCE
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },

    // STUDENT REFERENCE
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // STUDENT RESULT / POSITION
    position: {
      type: String,
      enum: ["first", "second", "third"],
      required: true,
    },

    // STUDENT SCORE (OPTIONAL)
    score: {
      type: Number,
      min: 0,
      default: null,
    },

    // TEACHER REMARKS
    remarks: {
      type: String,
      trim: true,
      default: "",
    },

    // TEACHER WHO ENTERED THE RESULT
    enteredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// A STUDENT CAN HAVE ONLY ONE RESULT PER EVENT
eventResultSchema.index(
  { eventId: 1, studentId: 1 },
  { unique: true }
);

// ONLY ONE STUDENT CAN HOLD EACH POSITION PER EVENT
eventResultSchema.index(
  { eventId: 1, position: 1 },
  { unique: true }
);

// CREATE MODEL
const EventResult = mongoose.model(
  "EventResult",
  eventResultSchema
);

export default EventResult;
