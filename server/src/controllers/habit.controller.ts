
import type { RequestHandler } from "express";
import { Types } from "mongoose";

import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import { habitQuerySchema } from "../validators/habit.validator.js";
import { countMonthlyCompletions } from "../utils/habitMetrics.js";
import type {
  CreateHabitInput,
  UpdateHabitInput,
  CompleteHabitInput,
  HabitQueryInput,
} from "../validators/habit.validator.js";

// Generate a consistent key for each scheduled period.
const getPeriodKey = (
  date: Date,
  frequency: "daily" | "weekly" | "monthly"
): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  if (frequency === "daily") {
    return `${year}-${month}-${day}`;
  }

  if (frequency === "monthly") {
    return `${year}-${month}`;
  }

  const monday = new Date(date);
  const weekday = monday.getUTCDay() || 7;
  monday.setUTCDate(monday.getUTCDate() - weekday + 1);

  const weekYear = monday.getUTCFullYear();
  const weekMonth = String(monday.getUTCMonth() + 1).padStart(2, "0");
  const weekDay = String(monday.getUTCDate()).padStart(2, "0");

  return `${weekYear}-${weekMonth}-${weekDay}`;
};

// Get the previous scheduled period.
const getPreviousPeriodKey = (
  date: Date,
  frequency: "daily" | "weekly" | "monthly"
): string => {
  const previous = new Date(date);

  if (frequency === "daily") {
    previous.setUTCDate(previous.getUTCDate() - 1);
  } else if (frequency === "weekly") {
    previous.setUTCDate(previous.getUTCDate() - 7);
  } else {
    previous.setUTCDate(1);
    previous.setUTCMonth(previous.getUTCMonth() - 1);
  }

  return getPeriodKey(previous, frequency);
};

// Calculate consecutive completed periods.
const calculateStreak = (
  periodKeys: string[],
  frequency: "daily" | "weekly" | "monthly"
): number => {
  const completed = new Set(periodKeys);
  let current = new Date();

  let key = getPeriodKey(current, frequency);
  let streak = 0;

  // If the current period is incomplete, allow a streak
  // to continue from the immediately preceding period.
  if (!completed.has(key)) {
    key = getPreviousPeriodKey(current, frequency);
  }

  while (completed.has(key)) {
    streak++;
    
    if (frequency === "daily") {
      current.setUTCDate(current.getUTCDate() - 1);
    } else if (frequency === "weekly") {
      current.setUTCDate(current.getUTCDate() - 7);
    } else {
      current.setUTCDate(1);
      current.setUTCMonth(current.getUTCMonth() - 1);
    }

    key = getPeriodKey(current, frequency);
  }

  return streak;
};

export const createHabit: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const { name, description, frequency, targetAmount, reminderTime } =
      req.body as CreateHabitInput;

    const habit = await Habit.create({
      user: req.user!._id,
      name,
      description,
      frequency,
      targetAmount,
      reminderTime: reminderTime ?? null,
    });

    res.status(201).json({
      success: true,
      message: "Habit created successfully",
      data: { habit },
    });
  } catch (error: unknown) {
    console.error("Create habit error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create habit",
    });
  }
};

export const getHabits: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const parsed = habitQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.issues,
      });
      return;
    }

    const { isActive, frequency, page, limit } =
      parsed.data as HabitQueryInput;

    const filter: {
      user: Types.ObjectId;
      isActive?: boolean;
      frequency?: "daily" | "weekly" | "monthly";
    } = { user: req.user!._id };

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    if (frequency) {
      filter.frequency = frequency;
    }

    const [habits, total] = await Promise.all([
      Habit.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Habit.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        habits,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Get habits error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve habits",
    });
  }
};

export const updateHabit: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid habit ID",
      });
      return;
    }

    const updates = req.body as UpdateHabitInput;

    const habit = await Habit.findOneAndUpdate(
      { _id: id, user: req.user!._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!habit) {
      res.status(404).json({
        success: false,
        message: "Habit not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Habit updated successfully",
      data: { habit },
    });
  } catch (error: unknown) {
    console.error("Update habit error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update habit",
    });
  }
};

// Archive rather than permanently delete, preserving completion history.
export const deleteHabit: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid habit ID",
      });
      return;
    }

    const habit = await Habit.findOneAndUpdate(
      { _id: id, user: req.user!._id },
      { $set: { isActive: false } },
      { new: true }
    );

    if (!habit) {
      res.status(404).json({
        success: false,
        message: "Habit not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Habit archived successfully",
    });
  } catch (error: unknown) {
    console.error("Archive habit error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to archive habit",
    });
  }
};

export const completeHabit: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid habit ID",
      });
      return;
    }

    const habit = await Habit.findOne({
      _id: id,
      user: req.user!._id,
      isActive: true,
    });

    if (!habit) {
      res.status(404).json({
        success: false,
        message: "Active habit not found",
      });
      return;
    }

    const { note } = req.body as CompleteHabitInput;
    const now = new Date();
    const periodKey = getPeriodKey(now, habit.frequency);

    const log = await HabitLog.create({
      user: req.user!._id,
      habit: habit._id,
      completedAt: now,
      periodKey,
      note,
    });

    res.status(201).json({
      success: true,
      message: "Habit marked as completed",
      data: { log },
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "This habit is already completed for the current period",
      });
      return;
    }

    console.error("Complete habit error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to complete habit",
    });
  }
};

export const undoHabitCompletion: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;
    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid habit ID" });
      return;
    }

    const habit = await Habit.findOne({
      _id: id, user: req.user!._id, isActive: true,
    });
    if (!habit) {
      res.status(404).json({ success: false, message: "Active habit not found" });
      return;
    }

    const periodKey = getPeriodKey(new Date(), habit.frequency);
    const log = await HabitLog.findOneAndDelete({
      user: req.user!._id, habit: habit._id, periodKey,
    });
    if (!log) {
      res.status(404).json({ success: false, message: "No completion exists for the current period" });
      return;
    }

    res.status(200).json({ success: true, message: "Current-period completion undone" });
  } catch (error: unknown) {
    console.error("Undo habit completion error:", error);
    res.status(500).json({ success: false, message: "Failed to undo habit completion" });
  }
};

export const getHabitHistory: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid habit ID",
      });
      return;
    }

    const habit = await Habit.findOne({
      _id: id,
      user: req.user!._id,
    });

    if (!habit) {
      res.status(404).json({
        success: false,
        message: "Habit not found",
      });
      return;
    }

    const logs = await HabitLog.find({
      habit: habit._id,
      user: req.user!._id,
    }).sort({ completedAt: -1 });

    const streak = calculateStreak(
      logs.map((log) => log.periodKey),
      habit.frequency
    );

    res.status(200).json({
      success: true,
      data: {
        habit,
        logs,
        stats: {
          totalCompletions: logs.length,
          currentStreak: streak,
        },
      },
    });
  } catch (error: unknown) {
    console.error("Get habit history error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve habit history",
    });
  }
};


export const getHabitSummary: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const userId = req.user!._id;

    const habits = await Habit.find({
      user: userId,
      isActive: true,
    });

    const logs = await HabitLog.find({ user: userId });

    // Calculate the current month's date boundaries.
    const now = new Date();

    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const nextMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
    );

    // Count completions by their actual completion timestamps.
    const completedThisMonth = countMonthlyCompletions(
      logs,
      monthStart,
      nextMonthStart
    );

    const totalCompletions = logs.length;

    const habitStats = await Promise.all(
      habits.map(async (habit) => {
        const habitLogs = logs.filter(
          (log) => log.habit.toString() === habit._id.toString()
        );

        return {
          habitId: habit._id,
          name: habit.name,
          frequency: habit.frequency,
          totalCompletions: habitLogs.length,
          currentStreak: calculateStreak(
            habitLogs.map((log) => log.periodKey),
            habit.frequency
          ),
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        totalActiveHabits: habits.length,
        totalCompletions,
        completedThisMonth,
        habits: habitStats,
      },
    });
  } catch (error: unknown) {
    console.error("Habit summary error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve habit summary",
    });
  }
};
