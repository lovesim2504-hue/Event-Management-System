
import mongoose from "mongoose";

const certificateSchema = new mongoose.Schema(
  {
    // UNIQUE CERTIFICATE NUMBER
    certificateId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // STUDENT REFERENCE
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // EVENT REFERENCE
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },

    // RESULT REFERENCE
    resultId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EventResult",
      default: null,
    },

    // CERTIFICATE TYPE
    certificateType: {
      type: String,
      enum: ["participation", "achievement"],
      required: true,
    },

    // STUDENT POSITION
    position: {
      type: String,
      enum: ["first", "second", "third"],
      default: null,
    },

    // TEACHER WHO ISSUED THE CERTIFICATE
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // CERTIFICATE ISSUE DATE
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// ONE CERTIFICATE PER STUDENT PER EVENT
certificateSchema.index(
  {
    studentId: 1,
    eventId: 1,
  },
  {
    unique: true,
  }
);

// CREATE CERTIFICATE MODEL
const Certificate = mongoose.model(
  "Certificate",
  certificateSchema
);

export default Certificate;
