
import type { RequestHandler } from "express";
import { Types } from "mongoose";

import SavingsGoal from "../models/SavingsGoal.js";
import GoalContribution from "../models/GoalContribution.js";

import {
  createGoalSchema,
  updateGoalSchema,
  contributionSchema,
  contributionQuerySchema,
} from "../validators/goal.validator.js";

import type {
  CreateGoalInput,
  UpdateGoalInput,
  ContributionInput,
} from "../validators/goal.validator.js";

// Create a savings goal.
export const createGoal: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const { name, description, targetAmount, deadline } =
      req.body as CreateGoalInput;

    const goal = await SavingsGoal.create({
      user: req.user!._id,
      name,
      description,
      targetAmount,
      deadline,
    });

    res.status(201).json({
      success: true,
      message: "Savings goal created successfully",
      data: { goal },
    });
  } catch (error: unknown) {
    console.error("Create goal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create savings goal",
    });
  }
};

// Get all savings goals with optional status filtering and pagination.
export const getGoals: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const status = req.query.status;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      (status !== undefined &&
        !["active", "completed", "cancelled"].includes(String(status)))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
      });
      return;
    }

    const filter: {
      user: Types.ObjectId;
      status?: "active" | "completed" | "cancelled";
    } = { user: req.user!._id };

    if (status) {
      filter.status = status as "active" | "completed" | "cancelled";
    }

    const [goals, total] = await Promise.all([
      SavingsGoal.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      SavingsGoal.countDocuments(filter),
    ]);

    const formattedGoals = goals.map((goal) => ({
      ...goal.toObject(),
      progress: Math.min(
        (goal.currentAmount / goal.targetAmount) * 100,
        100
      ),
      remainingAmount: Math.max(
        goal.targetAmount - goal.currentAmount,
        0
      ),
    }));

    res.status(200).json({
      success: true,
      data: {
        goals: formattedGoals,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Get goals error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve savings goals",
    });
  }
};

// Get a single savings goal.
export const getGoal: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid goal ID",
      });
      return;
    }

    const goal = await SavingsGoal.findOne({
      _id: id,
      user: req.user!._id,
    });

    if (!goal) {
      res.status(404).json({
        success: false,
        message: "Savings goal not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        goal,
        progress: Math.min(
          (goal.currentAmount / goal.targetAmount) * 100,
          100
        ),
        remainingAmount: Math.max(
          goal.targetAmount - goal.currentAmount,
          0
        ),
      },
    });
  } catch (error: unknown) {
    console.error("Get goal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve savings goal",
    });
  }
};

// Update a goal's details or cancel it.
export const updateGoal: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid goal ID",
      });
      return;
    }

    const updates = req.body as UpdateGoalInput;

    const goal = await SavingsGoal.findOne({
      _id: id,
      user: req.user!._id,
    });

    if (!goal) {
      res.status(404).json({
        success: false,
        message: "Savings goal not found",
      });
      return;
    }

    if (goal.status === "completed" || goal.status === "cancelled") {
      res.status(400).json({
        success: false,
        message: "This goal can no longer be updated",
      });
      return;
    }

    if (updates.targetAmount !== undefined) {
      if (updates.targetAmount <= goal.currentAmount) {
        res.status(400).json({
          success: false,
          message: "Target amount must be greater than current savings",
        });
        return;
      }
    }

    if (updates.status === "cancelled") {
      goal.status = "cancelled";
    }

    if (updates.name !== undefined) goal.name = updates.name;
    if (updates.description !== undefined) {
      goal.description = updates.description;
    }
    if (updates.targetAmount !== undefined) {
      goal.targetAmount = updates.targetAmount;
    }
    if (updates.deadline !== undefined) {
      goal.deadline = updates.deadline;
    }

    await goal.save();

    res.status(200).json({
      success: true,
      message: "Savings goal updated successfully",
      data: { goal },
    });
  } catch (error: unknown) {
    console.error("Update goal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update savings goal",
    });
  }
};

// Delete a goal and its contribution history.
export const deleteGoal: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid goal ID",
      });
      return;
    }

    const goal = await SavingsGoal.findOneAndDelete({
      _id: id,
      user: req.user!._id,
    });

    if (!goal) {
      res.status(404).json({
        success: false,
        message: "Savings goal not found",
      });
      return;
    }

    await GoalContribution.deleteMany({
      goal: goal._id,
      user: req.user!._id,
    });

    res.status(200).json({
      success: true,
      message: "Savings goal and contribution history deleted",
    });
  } catch (error: unknown) {
    console.error("Delete goal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete savings goal",
    });
  }
};

// Add money to a savings goal.
export const addContribution: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid goal ID",
      });
      return;
    }

    const { amount, note } = req.body as ContributionInput;

    // Atomic update prevents concurrent contributions from overwriting each other.
    const goal = await SavingsGoal.findOneAndUpdate(
      {
        _id: id,
        user: req.user!._id,
        status: "active",
      },
      [
        {
          $set: {
            currentAmount: {
              $add: ["$currentAmount", amount],
            },
            status: {
              $cond: [
                {
                  $gte: [
                    { $add: ["$currentAmount", amount] },
                    "$targetAmount",
                  ],
                },
                "completed",
                "active",
              ],
            },
          },
        },
      ],
      { 
        new: true,
        updatePipeline: true,
      }
    );

    if (!goal) {
      res.status(404).json({
        success: false,
        message: "Active savings goal not found",
      });
      return;
    }

    const contribution = await GoalContribution.create({
      user: req.user!._id,
      goal: goal._id,
      amount,
      note,
    });

    res.status(201).json({
      success: true,
      message: "Contribution added successfully",
      data: {
        contribution,
        goal,
        progress: Math.min(
          (goal.currentAmount / goal.targetAmount) * 100,
          100
        ),
        remainingAmount: Math.max(
          goal.targetAmount - goal.currentAmount,
          0
        ),
      },
    });
  } catch (error: unknown) {
    console.error("Add contribution error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add contribution",
    });
  }
};

// Retrieve contribution history for a goal.
export const getContributions: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid goal ID",
      });
      return;
    }

    const goal = await SavingsGoal.findOne({
      _id: id,
      user: req.user!._id,
    });

    if (!goal) {
      res.status(404).json({
        success: false,
        message: "Savings goal not found",
      });
      return;
    }

    const parsed = contributionQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.issues,
      });
      return;
    }

    const { page, limit } = parsed.data;

    const [contributions, total] = await Promise.all([
      GoalContribution.find({
        goal: goal._id,
        user: req.user!._id,
      })
        .sort({ contributedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      GoalContribution.countDocuments({
        goal: goal._id,
        user: req.user!._id,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        contributions,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Get contributions error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve contribution history",
    });
  }
};
