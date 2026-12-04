
import type { RequestHandler } from "express";

import { Types } from "mongoose";

import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Habit from "../models/Habit.js";
import SavingsGoal from "../models/SavingsGoal.js";
import Feedback from "../models/Feedback.js";

import { adminUserQuerySchema } from "../validators/admin.validator.js";

// Platform-wide statistics
export const getAdminOverview: RequestHandler = async (
  _req,
  res
): Promise<void> => {
  try {
    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalTransactions,
      totalHabits,
      activeGoals,
      totalFeedback,
      pendingFeedback,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: { $ne: false } }),
      User.countDocuments({ isActive: false }),
      Transaction.countDocuments(),
      Habit.countDocuments(),
      SavingsGoal.countDocuments({ status: "active" }),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: "pending" }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          inactive: inactiveUsers,
        },
        totalTransactions,
        totalHabits,
        activeGoals,
        feedback: {
          total: totalFeedback,
          pending: pendingFeedback,
        },
      },
    });
  } catch (error: unknown) {
    console.error("Admin overview error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch admin overview",
    });
  }
};

// Get users with search, filters and pagination
export const getAdminUsers: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const parsed = adminUserQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.issues,
      });
      return;
    }

    const { search, role, isActive, page, limit } = parsed.data;

    const filter = {
      ...(role && { role }),
      ...(isActive && { isActive: isActive === "true" }),
      ...(search && {
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("name email role isActive createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: users.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      data: users,
    });
  } catch (error: unknown) {
    console.error("Admin users error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// Get a user's account details and activity counts
export const getAdminUserById: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
      return;
    }

    const user = await User.findById(id).select(
      "name email role isActive createdAt updatedAt"
    );

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    const [transactions, habits, goals, feedback] = await Promise.all([
      Transaction.countDocuments({ user: user._id }),
      Habit.countDocuments({ user: user._id }),
      SavingsGoal.countDocuments({ user: user._id }),
      Feedback.countDocuments({ user: user._id }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        user,
        activity: {
          transactions,
          habits,
          goals,
          feedback,
        },
      },
    });
  } catch (error: unknown) {
    console.error("Admin user details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch user details",
    });
  }
};

// Activate or deactivate a user account
export const updateUserStatus: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
      return;
    }

    const { isActive } = req.body;

    // Prevent an administrator from deactivating their own account
    if (req.user!._id.toString() === id && !isActive) {
      res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account",
      });
      return;
    }

    const user = await User.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, runValidators: true }
    ).select("name email role isActive");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully`,
      data: user,
    });
  } catch (error: unknown) {
    console.error("Update user status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update user status",
    });
  }
};
