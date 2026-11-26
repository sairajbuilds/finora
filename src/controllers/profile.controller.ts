
import type { RequestHandler } from "express";
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import { toPaise, fromPaise } from "../utils/money.js";

const serializeProfile = (user: {
  toObject: () => Record<string, any>;
}) => {
  const data = user.toObject();
  const profile = data.profile ?? {};

  const {
    monthlyIncomePaise,
    ...restProfile
  } = profile;

  return {
    ...data,
    profile: {
      ...restProfile,
      currency: "INR",
      monthlyIncome: fromPaise(monthlyIncomePaise ?? 0),
    },
  };
};

// Get authenticated user's profile
export const getProfile: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const user = await User.findById(req.user!._id).select(
      "name email role isActive profile createdAt"
    );

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: serializeProfile(user),
    });
  } catch (error: unknown) {
    console.error("Get profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

// Update authenticated user's profile
export const updateProfile: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const { name, monthlyIncome } = req.body;

    const updates: {
      name?: string;
      "profile.currency"?: string;
      "profile.monthlyIncomePaise"?: number;
    } = {
      "profile.currency": "INR",
    };

    if (name !== undefined) {
      updates.name = name;
    }

    if (monthlyIncome !== undefined) {
      updates["profile.monthlyIncomePaise"] = toPaise(monthlyIncome);
    }

    const user = await User.findByIdAndUpdate(
      req.user!._id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select("name email role profile");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: serializeProfile(user),
    });
  } catch (error: unknown) {
    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

// Change authenticated user's password
export const changePassword: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user!._id).select("+password");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isPasswordValid) {
      res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
      return;
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error: unknown) {
    console.error("Change password error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to change password",
    });
  }
};
