import { z } from "zod";
import { USER_ROLES } from "../models/user.js";

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return res.status(400).json({
      message: errors[0]?.message || "Invalid request payload",
      errors,
    });
  }
  req.body = result.data;
  return next();
};

export const registerOrgSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  orgName: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters")
    .max(100),
});

export const joinOrgSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  inviteCode: z.string().trim().min(4, "Invite code is required").max(32),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const updateRoleSchema = z.object({
  role: z.enum(Object.values(USER_ROLES), {
    errorMap: () => ({
      message: `Role must be one of: ${Object.values(USER_ROLES).join(", ")}`,
    }),
  }),
});

export const askQuestionSchema = z.object({
  question: z.string().trim().min(1, "Question cannot be empty").max(4000),
  chatId: z.string().trim().optional(),
});
