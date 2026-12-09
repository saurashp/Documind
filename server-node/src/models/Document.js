import mongoose from "mongoose";
import { USER_ROLES } from "./user.js";

export const DOCUMENT_STATUS = Object.freeze({
  PROCESSING: "PROCESSING",
  READY: "READY",
  FAILED: "FAILED",
});

const documentSchema = new mongoose.Schema(
  {
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organisation",
      required: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fileName: {
      type: String,
      required: [true, "File name is required"],
      trim: true,
    },
    fileSize: {
      type: Number,
      required: [true, "File size is required"],
    },
    allowedRoles: {
      type: [
        {
          type: String,
          enum: Object.values(USER_ROLES),
        },
      ],
      default: [USER_ROLES.ORG_ADMIN],
    },
    status: {
      type: String,
      enum: Object.values(DOCUMENT_STATUS),
      default: DOCUMENT_STATUS.PROCESSING,
    },
    totalPages: {
      type: Number,
      default: 0,
    },
    totalChunks: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Document = mongoose.model("Document", documentSchema);

export default Document;
