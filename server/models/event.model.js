
import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
      title: { type: String, required: true, trim: true,},
       description: { type: String, required: true,trim: true,},
    category: { type: String,required: true,trim: true,},
    time: {type: String,required: true,trim: true,},
    date: {type: Date, required: true,},
    location: {type: String,required: true,trim: true,},
    organizer: { type: mongoose.Schema.Types.ObjectId,ref: "User",required: true,},
    eventLevel: {type: String,enum: ["department", "college"],required: true,default: "department",},
    department: {type: String,trim: true,default: null,},
    inChargeHODs: [
      { type: mongoose.Schema.Types.ObjectId,ref: "User",},
    ],
    eventCoordinatorHOD: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    banner: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },

    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);

// =====================================================
// EVENT VALIDATION
// =====================================================

eventSchema.pre("validate", function () {
  // DEPARTMENT EVENT
  if (this.eventLevel === "department") {
    if (!this.department) {
      throw new Error(
        "Department is required for department-level events."
      );
    }

    if (
      this.inChargeHODs &&
      this.inChargeHODs.length > 0
    ) {
      throw new Error(
        "Department-level events cannot have college event HOD in-charges."
      );
    }
  }

  // COLLEGE EVENT
  if (this.eventLevel === "college") {
    if (
      !this.inChargeHODs ||
      this.inChargeHODs.length === 0
    ) {
      throw new Error(
        "College-level events must have at least one HOD assigned as in-charge."
      );
    }
  }

  // COMPLETION VALIDATION
  if (this.isCompleted && this.status !== "approved") {
    throw new Error(
      "Only approved events can be marked as completed."
    );
  }

  // SET COMPLETION DATE
  if (this.isCompleted && !this.completedAt) {
    this.completedAt = new Date();
  }

  // RESET COMPLETION DATE
  if (!this.isCompleted) {
    this.completedAt = null;
  }
});

// =====================================================
// CREATE EVENT MODEL
// =====================================================

const Event = mongoose.model("Event", eventSchema);

export default Event;
