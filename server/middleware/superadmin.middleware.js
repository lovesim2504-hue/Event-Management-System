
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const superAdminMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Super Admin access required",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Super Admin Middleware Error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export default superAdminMiddleware;
