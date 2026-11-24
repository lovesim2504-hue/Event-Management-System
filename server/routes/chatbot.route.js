import express from "express";
import { chatWithEventHub } from "../controllers/chatbot.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authMiddleware, chatWithEventHub);

export default router;