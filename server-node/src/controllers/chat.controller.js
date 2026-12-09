import mongoose from "mongoose";
import Chat from "../models/Chat.js";
import { queryPythonRAG } from "../services/pythonBridge.js";

export const askQuestion = async (req, res) => {
  try {
    const { question, chatId } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ message: "Question is required" });
    }

    const trimmedQuestion = question.trim();
    let chat;

    if (chatId) {
      if (!mongoose.Types.ObjectId.isValid(chatId)) {
        return res.status(400).json({ message: "Invalid chatId" });
      }

      chat = await Chat.findOne({
        _id: chatId,
        userId: req.user.userId,
        orgId: req.user.orgId,
      });

      if (!chat) {
        return res.status(404).json({ message: "Chat not found" });
      }
    } else {
      chat = new Chat({
        orgId: req.user.orgId,
        userId: req.user.userId,
        title: trimmedQuestion.slice(0, 50),
        messages: [],
      });
    }

    const chatHistory = chat.messages.slice(-6).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Always use verified JWT orgId & role — never trust client body for tenant/role
    const { answer, citations = [] } = await queryPythonRAG({
      question: trimmedQuestion,
      orgId: req.user.orgId,
      userRole: req.user.role,
      chatHistory,
    });

    chat.messages.push(
      { role: "user", content: trimmedQuestion, citations: [] },
      { role: "assistant", content: answer, citations }
    );
    await chat.save();

    return res.status(200).json({
      chatId: chat._id,
      answer,
      citations,
    });
  } catch (error) {
    const statusCode = error.isAxiosError ? 502 : 500;
    const detail = error.response?.data?.detail || error.message;
    return res.status(statusCode).json({
      message: `Failed to process question: ${detail}`,
    });
  }
};

export const getUserChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      userId: req.user.userId,
      orgId: req.user.orgId,
    })
      .select("_id title updatedAt")
      .sort({ updatedAt: -1 });

    return res.status(200).json({ chats });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch chats" });
  }
};

export const getChatById = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({ message: "Invalid chatId" });
    }

    const chat = await Chat.findOne({
      _id: chatId,
      userId: req.user.userId,
      orgId: req.user.orgId,
    });

    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    return res.status(200).json({ chat });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch chat" });
  }
};

export const deleteChat = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({ message: "Invalid chatId" });
    }

    const deleted = await Chat.findOneAndDelete({
      _id: chatId,
      userId: req.user.userId,
      orgId: req.user.orgId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Chat not found" });
    }

    return res.status(200).json({ message: "Chat deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete chat" });
  }
};
