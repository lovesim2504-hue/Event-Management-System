
import User from "../models/user.model.js";
import Event from "../models/event.model.js";
import cloudinary from "../config/cloudinary.js";

// =====================================================
// DELETE OLD SIGNATURE FROM CLOUDINARY
// =====================================================

const deleteOldSignature = async (publicId) => {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Old signature deletion error:", error);
  }
};

// =====================================================
// UPLOAD PRINCIPAL SIGNATURE
// Super Admin only
// =====================================================

export const uploadPrincipalSignature = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a signature image",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user || user.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Super Admin access required",
      });
    }

    await deleteOldSignature(user.signaturePublicId);

    user.signatureUrl = req.file.path;
    user.signaturePublicId = req.file.filename;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Principal signature uploaded successfully",
      signatureUrl: user.signatureUrl,
    });
  } catch (error) {
    console.error("Principal Signature Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload Principal signature",
    });
  }
};

// =====================================================
// UPLOAD HOD SIGNATURE
// HOD only
// =====================================================

export const uploadHODSignature = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a signature image",
      });
    }

    const userId =
      req.user?._id || req.user?.id || req.user?.userId;

    const user = await User.findById(userId);

    if (!user || user.role !== "hod") {
      return res.status(403).json({
        success: false,
        message: "HOD access required",
      });
    }

    await deleteOldSignature(user.signaturePublicId);

    user.signatureUrl = req.file.path;
    user.signaturePublicId = req.file.filename;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "HOD signature uploaded successfully",
      signatureUrl: user.signatureUrl,
    });
  } catch (error) {
    console.error("HOD Signature Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload HOD signature",
    });
  }
};

// =====================================================
// ASSIGN EVENT COORDINATOR
// Super Admin only
// =====================================================

export const assignEventCoordinator = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { hodId } = req.body;

    if (!hodId) {
      return res.status(400).json({
        success: false,
        message: "Please select an HOD",
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const hod = await User.findById(hodId);

    if (!hod || hod.role !== "hod") {
      return res.status(400).json({
        success: false,
        message: "Selected user is not a valid HOD",
      });
    }

    if (event.eventLevel === "department") {
      const eventDepartment = (
        event.department || ""
      ).trim().toLowerCase();

      const hodDepartment = (
        hod.department || ""
      ).trim().toLowerCase();

      if (eventDepartment !== hodDepartment) {
        return res.status(400).json({
          success: false,
          message: "HOD must belong to the event department",
        });
      }
    } else if (event.eventLevel === "college") {
      const isInCharge = (event.inChargeHODs || []).some(
        (id) => id.toString() === hod._id.toString()
      );

      if (!isInCharge) {
        return res.status(400).json({
          success: false,
          message: "HOD must be an in-charge of this college event",
        });
      }
    }

    event.eventCoordinatorHOD = hod._id;

    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event Coordinator assigned successfully",
      eventCoordinatorHOD: {
        _id: hod._id,
        name: hod.name,
        department: hod.department,
      },
    });
  } catch (error) {
    console.error("Assign Coordinator Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to assign Event Coordinator",
    });
  }
};
