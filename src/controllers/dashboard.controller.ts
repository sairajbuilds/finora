
import type { RequestHandler } from "express";

import Transaction from "../models/Transaction.js";
import Holding from "../models/Holding.js";
import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import SavingsGoal from "../models/SavingsGoal.js";

export const getDashboardOverview: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const userId = req.user!._id;

    const [transactions, holdings, activeHabits, activeGoals] =
      await Promise.all([
        Transaction.aggregate([
          { $match: { user: userId } },
          {
            $group: {
              _id: "$type",
              total: { $sum: "$amount" },
              count: { $sum: 1 },
            },
          },
        ]),
        Holding.aggregate([
          { $match: { user: userId } },
          {
            $group: {
              _id: "$type",
              total: { $sum: "$value" },
            },
          },
        ]),
        Habit.countDocuments({ user: userId, isActive: true }),
        SavingsGoal.countDocuments({
          user: userId,
          status: "active",
        }),
      ]);

    const income =
      transactions.find((item) => item._id === "income")?.total ?? 0;

    const expenses =
      transactions.find((item) => item._id === "expense")?.total ?? 0;

    const totalAssets =
      holdings.find((item) => item._id === "asset")?.total ?? 0;

    const totalLiabilities =
      holdings.find((item) => item._id === "liability")?.total ?? 0;

    const savings = income - expenses;
    const savingsRate =
      income > 0 ? (savings / income) * 100 : 0;

    res.status(200).json({
      success: true,
      data: {
        income,
        expenses,
        savings,
        savingsRate: Number(savingsRate.toFixed(2)),
        totalAssets,
        totalLiabilities,
        netWorth: totalAssets - totalLiabilities,
        activeHabits,
        activeGoals,
      },
    });
  } catch (error: unknown) {
    console.error("Dashboard overview error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard overview",
    });
  }
};

export const getCashflow: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const userId = req.user!._id;

    const now = new Date();
    const startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );

    const cashflow = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: "$date" },
            year: { $year: "$date" },
          },
          income: {
            $sum: {
              $cond: [{ $eq: ["$type", "income"] }, "$amount", 0],
            },
          },
          expenses: {
            $sum: {
              $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0],
            },
          },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    res.status(200).json({
      success: true,
      data: cashflow.map((item) => ({
        month: `${item._id.year}-${String(item._id.month).padStart(2, "0")}`,
        income: item.income,
        expenses: item.expenses,
        savings: item.income - item.expenses,
      })),
    });
  } catch (error: unknown) {
    console.error("Dashboard cashflow error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch cashflow",
    });
  }
};

export const getRecentTransactions: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const userId = req.user!._id;

    const limit = Math.min(
      Math.max(Number(req.query.limit) || 5, 1),
      20
    );

    const transactions = await Transaction.find({ user: userId })
      .sort({ date: -1, createdAt: -1 })
      .limit(limit);

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error: unknown) {
    console.error("Recent transactions error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch recent transactions",
    });
  }
};

export const getHabitProgress: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const userId = req.user!._id;

    const habits = await Habit.find({
      user: userId,
      isActive: true,
    }).sort({ createdAt: -1 });

    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);

    const logs = await HabitLog.find({
      user: userId,
      completedAt: { $gte: startOfMonth },
    }).sort({ completedAt: -1 });

    const progress = habits.map((habit) => {
      const habitLogs = logs.filter(
        (log) => log.habit.toString() === habit._id.toString()
      );

      return {
        id: habit._id,
        name: habit.name,
        frequency: habit.frequency,
        completedThisMonth: habitLogs.length,
        lastCompletedAt: habitLogs[0]?.completedAt ?? null,
      };
    });

    res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error: unknown) {
    console.error("Habit progress error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch habit progress",
    });
  }
};

export const getGoalsProgress: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const userId = req.user!._id;

    const goals = await SavingsGoal.find({
      user: userId,
      status: "active",
    }).sort({ deadline: 1, createdAt: -1 });

    const progress = goals.map((goal) => ({
      id: goal._id,
      name: goal.name,
      targetAmount: goal.targetAmount,
      currentAmount: goal.currentAmount,
      remainingAmount: Math.max(
        goal.targetAmount - goal.currentAmount,
        0
      ),
      progress: Math.min(
        (goal.currentAmount / goal.targetAmount) * 100,
        100
      ),
      deadline: goal.deadline ?? null,
    }));

    res.status(200).json({
      success: true,
      count: progress.length,
      data: progress,
    });
  } catch (error: unknown) {
    console.error("Goals progress error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch goals progress",
    });
  }
};
