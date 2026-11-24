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

// NOTIFICATION ROUTE
import notificationRoutes from "./routes/notification.route.js";
import feedbackRoutes from "./routes/feedback.route.js";
//ChatBot
import chatbotRoutes from "./routes/chatbot.route.js";

// DATABASE
import connectDB from "./config/db.js";

const app = express();

// PATH SETUP

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


// MIDDLEWARE

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true,
  })
);


// STATIC UPLOADS

app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "uploads")
  )
);

// API ROUTES 

// AUTH
app.use(
  "/api/v1/auth",
  authRoutes
);

// SUPER ADMIN
app.use(
  "/api/v1/superadmin",
  superAdminRoutes
);

// EVENTS
app.use(
  "/api/v1/events",
  eventRoutes
);

// REGISTRATIONS
app.use(
  "/api/v1/registrations",
  registrationRoutes
);

// HOD
app.use(
  "/api/v1/hod",
  hodRoutes
);

// NOTIFICATIONS
app.use(
  "/api/v1/notifications",
  notificationRoutes
);

// ATTENDANCE
app.use(
  "/api/v1/attendance",
  attendanceRoute
);
app.use("/api/v1/feedback", feedbackRoutes);
// CERTIFICATES
app.use(
  "/api/v1/certificates",
  certificateRoute
);

// EVENT RESULTS
app.use(
  "/api/v1/results",
  resultRoutes
);
// AI CHATBOT
app.use(
  "/api/v1/chatbot",
  chatbotRoutes
);

// ROOT / TEST ROUTE

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Management API is running",
  });
});

// 404 API HANDLER

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// GLOBAL ERROR HANDLER

app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err);

  res.status(err.status || 500).json({
    success: false,
    message:
      err.message ||
      "Internal server error",
  });
});

// SERVER

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await connectDB();

    console.log("MongoDB connection completed.");

    app.listen(PORT, () => {
      console.log(
        `Server running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("STARTUP ERROR:", error);

    process.exit(1);
  }
};

startServer();
