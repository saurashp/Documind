import crypto from "crypto";
import mongoose from "mongoose";

const generateCode = (length = 8) => {
  return crypto
    .randomBytes(Math.ceil(length / 2))
    .toString("hex")
    .slice(0, length)
    .toUpperCase();
};

const organisationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Organisation / workspace name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    slug: {
      type: String,
      required: [true, "Organisation slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    inviteCode: {
      type: String,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate an invite code when a new organisation is created
organisationSchema.pre("save", function (next) {
  if (!this.inviteCode) {
    this.inviteCode = generateCode(8);
  }
  next();
});

// Helper to generate a fresh invite code (e.g. when ORG_ADMIN rotates it)
organisationSchema.statics.createInviteCode = function (length = 8) {
  return generateCode(length);
};

organisationSchema.methods.regenerateInviteCode = async function () {
  this.inviteCode = generateCode(8);
  await this.save();
  return this.inviteCode;
};

const Organisation = mongoose.model("Organisation", organisationSchema);

export default Organisation;
