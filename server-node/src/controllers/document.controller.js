import mongoose from "mongoose";
import Document, { DOCUMENT_STATUS } from "../models/Document.js";
import { USER_ROLES } from "../models/user.js";
import { sendPdfToPython } from "../services/pythonBridge.js";

const VALID_ROLES = new Set(Object.values(USER_ROLES));

const parseAllowedRoles = (rawRoles) => {
  if (!rawRoles) {
    return [USER_ROLES.ORG_ADMIN];
  }

  let parsed = [];
  if (Array.isArray(rawRoles)) {
    parsed = rawRoles;
  } else if (typeof rawRoles === "string") {
    const trimmed = rawRoles.trim();
    if (trimmed.startsWith("[")) {
      try {
        const jsonParsed = JSON.parse(trimmed);
        if (Array.isArray(jsonParsed)) {
          parsed = jsonParsed;
        }
      } catch {
        parsed = [];
      }
    }
    if (parsed.length === 0) {
      parsed = trimmed.split(",").map((r) => r.trim());
    }
  }

  const valid = parsed.filter((role) => VALID_ROLES.has(role));
  const roleSet = new Set(valid);
  // Always include ORG_ADMIN so admins are never locked out of org documents
  roleSet.add(USER_ROLES.ORG_ADMIN);

  return Array.from(roleSet);
};

export const uploadDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "PDF file is required" });
  }

  const allowedRoles = parseAllowedRoles(req.body.allowedRoles);

  let doc;
  try {
    doc = await Document.create({
      orgId: req.user.orgId,
      uploadedBy: req.user.userId,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      allowedRoles,
      status: DOCUMENT_STATUS.PROCESSING,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create document record" });
  }

  try {
    const aiResult = await sendPdfToPython({
      fileBuffer: req.file.buffer,
      fileName: req.file.originalname,
      orgId: req.user.orgId,
      documentId: doc._id,
      allowedRoles,
    });

    doc.status = DOCUMENT_STATUS.READY;
    doc.totalPages = aiResult.totalPages ?? 0;
    doc.totalChunks = aiResult.totalChunks ?? 0;
    await doc.save();

    return res.status(201).json({ document: doc });
  } catch (error) {
    doc.status = DOCUMENT_STATUS.FAILED;
    await doc.save();

    const statusCode = error.isAxiosError ? 502 : 500;
    const detail = error.response?.data?.detail || error.message;
    return res.status(statusCode).json({
      message: `Document ingestion failed: ${detail}`,
      document: doc,
    });
  }
};

export const getDocuments = async (req, res) => {
  try {
    const documents = await Document.find({
      orgId: req.user.orgId,
      allowedRoles: req.user.role,
    })
      .populate("uploadedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({ documents });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch documents" });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const { docId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({ message: "Invalid document ID" });
    }

    const deletedDoc = await Document.findOneAndDelete({
      _id: docId,
      orgId: req.user.orgId,
    });

    if (!deletedDoc) {
      return res.status(404).json({ message: "Document not found" });
    }

    await mongoose.connection
      .collection("document_chunks")
      .deleteMany({ documentId: String(docId), orgId: String(req.user.orgId) });

    return res.status(200).json({ message: "Document deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete document" });
  }
};
