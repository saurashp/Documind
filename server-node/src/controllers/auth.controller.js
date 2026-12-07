import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Organisation from "../models/organisation.js";
import User, { USER_ROLES } from "../models/user.js";
import { generateTokens, setRefreshCookie } from "../utils/token.js";

const buildUniqueSlug = async (orgName) => {
  const baseSlug = orgName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "workspace";

  const existing = await Organisation.findOne({ slug: baseSlug });
  if (!existing) return baseSlug;

  const suffix = crypto.randomBytes(2).toString("hex");
  return `${baseSlug}-${suffix}`;
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  orgId: user.orgId,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
});

export const registerOrg = async (req, res) => {
  try {
    const { name, email, password, orgName } = req.body;

    if (!name || !email || !password || !orgName) {
      return res.status(400).json({
        message: "name, email, password, and orgName are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const slug = await buildUniqueSlug(orgName);
    const userId = new mongoose.Types.ObjectId();

    const org = await Organisation.create({
      name: orgName.trim(),
      slug,
      ownerId: userId,
    });

    let user;
    try {
      user = await User.create({
        _id: userId,
        name: name.trim(),
        email: normalizedEmail,
        password,
        orgId: org._id,
        role: USER_ROLES.ORG_ADMIN,
      });
    } catch (userError) {
      await Organisation.findByIdAndDelete(org._id);
      throw userError;
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setRefreshCookie(res, refreshToken);

    return res.status(201).json({
      accessToken,
      user: sanitizeUser(user),
      organisation: {
        _id: org._id,
        name: org.name,
        slug: org.slug,
        inviteCode: org.inviteCode,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Failed to register organisation" });
  }
};

export const joinOrg = async (req, res) => {
  try {
    const { name, email, password, inviteCode } = req.body;

    if (!name || !email || !password || !inviteCode) {
      return res.status(400).json({
        message: "name, email, password, and inviteCode are required",
      });
    }

    const org = await Organisation.findOne({
      inviteCode: inviteCode.trim().toUpperCase(),
      isActive: true,
    });
    if (!org) {
      return res.status(404).json({ message: "Invalid or inactive invite code" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      orgId: org._id,
      role: USER_ROLES.MEMBER,
    });

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setRefreshCookie(res, refreshToken);

    return res.status(201).json({
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Failed to join organisation" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Account is deactivated" });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      accessToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: "Login failed" });
  }
};

export const refreshAccessToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ message: "Refresh token missing" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return res.status(401).json({ message: "Invalid or expired refresh token" });
    }

    const user = await User.findById(decoded.userId).select("+refreshToken");
    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ message: "Refresh token mismatch" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Account is deactivated" });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    user.refreshToken = refreshToken;
    await user.save();

    setRefreshCookie(res, refreshToken);

    return res.status(200).json({ accessToken });
  } catch (error) {
    return res.status(500).json({ message: "Failed to refresh token" });
  }
};

export const logout = async (req, res) => {
  try {
    let userId = req.user?.userId;

    if (!userId && req.cookies?.refreshToken) {
      try {
        const decoded = jwt.verify(
          req.cookies.refreshToken,
          process.env.JWT_REFRESH_SECRET
        );
        userId = decoded.userId;
      } catch {
        // Ignore invalid/expired token on logout; still clear cookie
      }
    }

    if (userId) {
      await User.findByIdAndUpdate(userId, { $set: { refreshToken: null } });
    }

    res.clearCookie("refreshToken", getCookieOptions());
    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Logout failed" });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).populate(
      "orgId",
      "name slug inviteCode isActive"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ user });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch user profile" });
  }
};
