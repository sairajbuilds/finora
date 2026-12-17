
import type { RequestHandler } from "express";

import Transaction from "../models/Transaction.js";
import Holding from "../models/Holding.js";
import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import SavingsGoal from "../models/SavingsGoal.js";
import { fromPaise } from "../utils/money.js";
import { countMonthlyCompletions } from "../utils/habitMetrics.js";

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
              totalPaise: { $sum: "$amountPaise" },
              count: { $sum: 1 },
            },
          },
        ]),
        Holding.aggregate([
          { $match: { user: userId } },
          {
            $group: {
              _id: "$type",
              totalPaise: { $sum: "$valuePaise" },
            },
          },
        ]),
        Habit.countDocuments({ user: userId, isActive: true }),
        SavingsGoal.countDocuments({
          user: userId,
          status: "active",
        }),
      ]);

    const incomePaise =
      transactions.find((item) => item._id === "income")?.totalPaise ?? 0;

    const expensesPaise =
      transactions.find((item) => item._id === "expense")?.totalPaise ?? 0;

    const totalAssetsPaise =
      holdings.find((item) => item._id === "asset")?.totalPaise ?? 0;

    const totalLiabilitiesPaise =
      holdings.find((item) => item._id === "liability")?.totalPaise ?? 0;

    const savingsPaise = incomePaise - expensesPaise;

    const savingsRate =
      incomePaise > 0
        ? (savingsPaise / incomePaise) * 100
        : 0;

    res.status(200).json({
      success: true,
      data: {
        income: fromPaise(incomePaise),
        expenses: fromPaise(expensesPaise),
        savings: fromPaise(savingsPaise),
        savingsRate: Number(savingsRate.toFixed(2)),
        totalAssets: fromPaise(totalAssetsPaise),
        totalLiabilities: fromPaise(totalLiabilitiesPaise),
        netWorth: fromPaise(
          totalAssetsPaise - totalLiabilitiesPaise
        ),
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
          incomePaise: {
            $sum: {
              $cond: [
                { $eq: ["$type", "income"] },
                "$amountPaise",
                0,
              ],
            },
          },
          expensesPaise: {
            $sum: {
              $cond: [
                { $eq: ["$type", "expense"] },
                "$amountPaise",
                0,
              ],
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
        income: fromPaise(item.incomePaise),
        expenses: fromPaise(item.expensesPaise),
        savings: fromPaise(
          item.incomePaise - item.expensesPaise
        ),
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

    const serializedTransactions = transactions.map((transaction) => {
      const data = transaction.toObject();
      const { amountPaise, ...rest } = data;

      return {
        ...rest,
        amount: fromPaise(amountPaise),
      };
    });

    res.status(200).json({
      success: true,
      count: serializedTransactions.length,
      data: serializedTransactions,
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

    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const startOfNextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const logs = await HabitLog.find({
      user: userId,
      completedAt: { $gte: startOfMonth, $lt: startOfNextMonth },
    }).sort({ completedAt: -1 });

    const completedThisMonthTotal = countMonthlyCompletions(
      logs,
      startOfMonth,
      startOfNextMonth
    );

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
      data: {
        habits: progress,
        completedThisMonth: completedThisMonthTotal,
      },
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

    const progress = goals.map((goal) => {
      const targetAmountPaise = goal.targetAmountPaise;
      const currentAmountPaise = goal.currentAmountPaise;

      const remainingAmountPaise = Math.max(
        targetAmountPaise - currentAmountPaise,
        0
      );

      const progressPercentage =
        targetAmountPaise > 0
          ? Math.min(
              (currentAmountPaise / targetAmountPaise) * 100,
              100
            )
          : 0;

      return {
        id: goal._id,
        name: goal.name,
        targetAmount: fromPaise(targetAmountPaise),
        currentAmount: fromPaise(currentAmountPaise),
        remainingAmount: fromPaise(remainingAmountPaise),
        progress: Number(progressPercentage.toFixed(2)),
        deadline: goal.deadline ?? null,
      };
    });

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
