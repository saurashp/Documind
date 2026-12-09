import { Router } from "express";
import {
  deleteDocument,
  getDocuments,
  uploadDocument,
} from "../controllers/document.controller.js";
import { requireRole, verifyJWT } from "../middleware/auth.middleware.js";
import { uploadPDF } from "../middleware/upload.middleware.js";
import { USER_ROLES } from "../models/user.js";

const router = Router();

router.use(verifyJWT);

router.post(
  "/upload",
  requireRole(USER_ROLES.ORG_ADMIN, USER_ROLES.MANAGER),
  uploadPDF.single("file"),
  uploadDocument
);

router.get("/", getDocuments);

router.delete(
  "/:docId",
  requireRole(USER_ROLES.ORG_ADMIN, USER_ROLES.MANAGER),
  deleteDocument
);

// Handle Multer upload errors (e.g., file size > 10MB or non-PDF) as clean JSON 400s
router.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message || "File upload error" });
  }
  return next();
});

export default router;
