import type { RequestHandler } from "express";

import { Types } from "mongoose";

import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Habit from "../models/Habit.js";
import SavingsGoal from "../models/SavingsGoal.js";
import Feedback from "../models/Feedback.js";

import { adminUserQuerySchema } from "../validators/admin.validator.js";
import HabitLog from "../models/HabitLog.js";
import GoalContribution from "../models/GoalContribution.js";
import { getActiveHabitIds } from "../utils/habitMetrics.js";

// Platform-wide statistics
export const getAdminOverview: RequestHandler = async (
  _req,
  res
): Promise<void> => {
  try {
    const now = new Date();

    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const nextMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
    );

    const thirtyDaysAgo = new Date(
      now.getTime() - 30 * 24 * 60 * 60 * 1000
    );

    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalTransactions,
      totalHabits,
      activeGoals,
      completedGoals,
      totalFeedback,
      pendingFeedback,
      habits,
      habitLogs,
      monthlyTransactions,
      transactionActivity,
      transactionUsers,
      habitUsers,
      contributionUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: { $ne: false } }),
      User.countDocuments({ isActive: false }),
      Transaction.countDocuments(),
      Habit.countDocuments(),
      SavingsGoal.countDocuments({ status: "active" }),
      SavingsGoal.countDocuments({ status: "completed" }),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: "pending" }),

      Habit.find({
        createdAt: { $lt: nextMonthStart },
      }).select("frequency createdAt isActive"),

      HabitLog.find({
        completedAt: { $gte: monthStart, $lt: nextMonthStart },
      }).select("habit periodKey"),

      Transaction.countDocuments({
        date: { $gte: monthStart, $lt: nextMonthStart },
      }),

      Transaction.aggregate([
        {
          $match: {
            date: { $gte: monthStart, $lt: nextMonthStart },
          },
        },
        {
          $group: {
            _id: "$type",
            totalPaise: { $sum: "$amountPaise" },
          },
        },
      ]),

      Transaction.distinct("user", {
        date: { $gte: thirtyDaysAgo },
      }),

      HabitLog.distinct("user", {
        completedAt: { $gte: thirtyDaysAgo },
      }),

      GoalContribution.distinct("user", {
        contributedAt: { $gte: thirtyDaysAgo },
      }),
    ]);

    // This platform KPI intentionally evaluates currently active habits only.
    const activeHabitIds = getActiveHabitIds(habits);
    const activeHabits = habits.filter((habit) =>
      activeHabitIds.has(habit._id.toString())
    );

    // Calculate the expected scheduled periods for active habits.
    let expectedHabitCompletions = 0;

    for (const habit of activeHabits) {
      const createdAt = new Date(habit.createdAt);
      const start = createdAt > monthStart ? createdAt : monthStart;

      if (habit.frequency === "daily") {
        const startDay = Date.UTC(
          start.getUTCFullYear(),
          start.getUTCMonth(),
          start.getUTCDate()
        );

        const currentDay = Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate()
        );

        expectedHabitCompletions +=
          Math.floor((currentDay - startDay) / 86_400_000) + 1;
      } else if (habit.frequency === "weekly") {
        const firstMonday = new Date(start);
        const weekday = firstMonday.getUTCDay() || 7;
        firstMonday.setUTCDate(
          firstMonday.getUTCDate() - weekday + 1
        );
        firstMonday.setUTCHours(0, 0, 0, 0);

        const currentMonday = new Date(now);
        const currentWeekday = currentMonday.getUTCDay() || 7;
        currentMonday.setUTCDate(
          currentMonday.getUTCDate() - currentWeekday + 1
        );
        currentMonday.setUTCHours(0, 0, 0, 0);

        expectedHabitCompletions +=
          Math.floor(
            (currentMonday.getTime() - firstMonday.getTime()) /
              (7 * 86_400_000)
          ) + 1;
      } else {
        expectedHabitCompletions += 1;
      }
    }

    const completedHabitCompletions = habitLogs.filter((log) =>
      activeHabitIds.has(log.habit.toString())
    ).length;

    const habitCompletionRate =
      expectedHabitCompletions > 0
        ? Math.min(
            100,
            Math.round(
              (completedHabitCompletions /
                expectedHabitCompletions) *
                100
            )
          )
        : 0;

    const eligibleGoals = activeGoals + completedGoals;

    const savingsGoalCompletionRate =
      eligibleGoals > 0
        ? Math.round((completedGoals / eligibleGoals) * 100)
        : 0;

    // Count distinct users with any recorded activity in the last 30 days.
    const engagedUserIds = new Set([
      ...transactionUsers.map(String),
      ...habitUsers.map(String),
      ...contributionUsers.map(String),
    ]);

    const engagedActiveUsers =
        engagedUserIds.size > 0
        ? await User.countDocuments({
        _id: { $in: [...engagedUserIds] },
        isActive: { $ne: false },
      })
      : 0;

const engagementRate =
  activeUsers > 0
    ? Math.round((engagedActiveUsers / activeUsers) * 100)
    : 0;

    const incomePaise =
      transactionActivity.find((item) => item._id === "income")
        ?.totalPaise ?? 0;

    const expensePaise =
      transactionActivity.find((item) => item._id === "expense")
        ?.totalPaise ?? 0;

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
        analytics: {
          habitCompletionRate,
          savingsGoalCompletionRate,
          engagementRate,
          monthlyFinancialActivity: {
            transactionCount: monthlyTransactions,
            income: incomePaise / 100,
            expenses: expensePaise / 100,
          },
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
