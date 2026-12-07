import crypto from "crypto";
import mongoose from "mongoose";
import Organisation from "../models/organisation.js";
import User, { USER_ROLES } from "../models/user.js";

export const getOrgMembers = async (req, res) => {
  try {
    const members = await User.find({ orgId: req.user.orgId })
      .select("name email role createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({ members });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch organisation members" });
  }
};

export const updateMemberRole = async (req, res) => {
  try {
    const { memberId } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({ message: "Invalid memberId" });
    }

    if (!Object.values(USER_ROLES).includes(role)) {
      return res.status(400).json({
        message: `Invalid role. Allowed roles: ${Object.values(USER_ROLES).join(", ")}`,
      });
    }

    if (memberId === req.user.userId.toString()) {
      return res.status(400).json({ message: "You cannot change your own role" });
    }

    const updatedMember = await User.findOneAndUpdate(
      { _id: memberId, orgId: req.user.orgId },
      { $set: { role } },
      { new: true, runValidators: true }
    ).select("name email role createdAt");

    if (!updatedMember) {
      return res.status(404).json({ message: "Member not found in your organisation" });
    }

    return res.status(200).json({ member: updatedMember });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update member role" });
  }
};

export const regenerateInviteCode = async (req, res) => {
  try {
    const newInviteCode = crypto.randomBytes(4).toString("hex").toUpperCase();

    const org = await Organisation.findByIdAndUpdate(
      req.user.orgId,
      { $set: { inviteCode: newInviteCode } },
      { new: true }
    );

    if (!org) {
      return res.status(404).json({ message: "Organisation not found" });
    }

    return res.status(200).json({ inviteCode: org.inviteCode });
  } catch (error) {
    return res.status(500).json({ message: "Failed to regenerate invite code" });
  }
};
