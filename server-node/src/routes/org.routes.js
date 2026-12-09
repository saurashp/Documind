import { Router } from "express";
import {
  getOrgMembers,
  regenerateInviteCode,
  updateMemberRole,
} from "../controllers/org.controller.js";
import { requireRole, verifyJWT } from "../middleware/auth.middleware.js";
import { updateRoleSchema, validate } from "../middleware/validate.middleware.js";
import { USER_ROLES } from "../models/user.js";

const router = Router();

router.use(verifyJWT);

router.get("/members", getOrgMembers);
router.patch(
  "/members/:memberId/role",
  requireRole(USER_ROLES.ORG_ADMIN),
  validate(updateRoleSchema),
  updateMemberRole
);
router.post(
  "/invite-code/regenerate",
  requireRole(USER_ROLES.ORG_ADMIN),
  regenerateInviteCode
);

export default router;
