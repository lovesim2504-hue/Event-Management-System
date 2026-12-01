
import "dotenv/config";

import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

// ROUTE IMPORTS
import superAdminRoutes from "./routes/superadmin.route.js";
import authRoutes from "./routes/auth.route.js";
import eventRoutes from "./routes/event.route.js";
import registrationRoutes from "./routes/registration.route.js";
import hodRoutes from "./routes/hod.route.js";
import attendanceRoute from "./routes/attendance.route.js";
import certificateRoute from "./routes/certificate.route.js";
import resultRoutes from "./routes/result.route.js";
import notificationRoutes from "./routes/notification.route.js";
import feedbackRoutes from "./routes/feedback.route.js";
import chatbotRoutes from "./routes/chatbot.route.js";

// DATABASE
import connectDB from "./config/db.js";

const app = express();

// PATH SETUP
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SERVER CONFIGURATION
const PORT = process.env.PORT || 8000;

app.set("trust proxy", 1);

// CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://event-management-system-five-wheat.vercel.app",
  "https://event-management-system-eorxaxo3f-event-hub10.vercel.app",
  ...(process.env.FRONTEND_URL || "").split(","),
]
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }

      console.error("CORS blocked origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// BODY PARSING
app.use(express.json({ limit: "10mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "10mb",
  })
);

// STATIC UPLOADS
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// API ROUTES
app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/superadmin", superAdminRoutes);

app.use("/api/v1/events", eventRoutes);

app.use("/api/v1/registrations", registrationRoutes);

app.use("/api/v1/hod", hodRoutes);

app.use("/api/v1/notifications", notificationRoutes);

app.use("/api/v1/attendance", attendanceRoute);

app.use("/api/v1/feedback", feedbackRoutes);

app.use("/api/v1/certificates", certificateRoute);

app.use("/api/v1/results", resultRoutes);

app.use("/api/v1/chatbot", chatbotRoutes);

// ROOT / HEALTH CHECK ROUTE
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHub API is running successfully",
    environment: process.env.NODE_ENV || "development",
  });
});

// 404 HANDLER
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// START SERVER
const startServer = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await connectDB();

    console.log("MongoDB connected successfully.");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`EventHub server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("STARTUP ERROR:", error.message);
    process.exit(1);
  }
};

startServer();
