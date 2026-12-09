import { Router } from "express";
import {
  getMe,
  joinOrg,
  login,
  logout,
  refreshAccessToken,
  registerOrg,
} from "../controllers/auth.controller.js";
import { requireRole, verifyJWT } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rateLimit.middleware.js";
import {
  joinOrgSchema,
  loginSchema,
  registerOrgSchema,
  validate,
} from "../middleware/validate.middleware.js";
import { USER_ROLES } from "../models/user.js";

const router = Router();

// Public routes
router.post("/register-org", authLimiter, validate(registerOrgSchema), registerOrg);
router.post("/join-org", authLimiter, validate(joinOrgSchema), joinOrg);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/refresh", refreshAccessToken);

// Protected routes
router.post("/logout", verifyJWT, logout);
router.get("/me", verifyJWT, getMe);

// RBAC test route
router.get("/admin-only", verifyJWT, requireRole(USER_ROLES.ORG_ADMIN), (req, res) => {
  res.status(200).json({
    message: "Admin access granted",
    user: req.user,
  });
});

export default router;
