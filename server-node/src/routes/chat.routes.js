import { Router } from "express";
import {
  askQuestion,
  deleteChat,
  getChatById,
  getUserChats,
} from "../controllers/chat.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { chatLimiter } from "../middleware/rateLimit.middleware.js";
import { askQuestionSchema, validate } from "../middleware/validate.middleware.js";

const router = Router();

router.use(verifyJWT);

router.post("/ask", chatLimiter, validate(askQuestionSchema), askQuestion);
router.get("/", getUserChats);
router.get("/:chatId", getChatById);
router.delete("/:chatId", deleteChat);

export default router;
