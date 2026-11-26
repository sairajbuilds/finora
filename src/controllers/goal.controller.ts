
import type { RequestHandler } from "express";
import mongoose, { Types } from "mongoose";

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

import { toPaise, fromPaise } from "../utils/money.js";

// Convert stored paise into rupees for API responses.
const serializeGoal = (goal: InstanceType<typeof SavingsGoal>) => {
  const data = goal.toObject();

  const {
    targetAmountPaise,
    currentAmountPaise,
    ...rest
  } = data;

  const targetAmount = fromPaise(targetAmountPaise);
  const currentAmount = fromPaise(currentAmountPaise);

  return {
    ...rest,
    targetAmount,
    currentAmount,
  };
};

const getGoalProgress = (
  currentAmountPaise: number,
  targetAmountPaise: number
) => ({
  progress: Math.min(
    (currentAmountPaise / targetAmountPaise) * 100,
    100
  ),
  remainingAmount: fromPaise(
    Math.max(targetAmountPaise - currentAmountPaise, 0)
  ),
});

const serializeContribution = (
  contribution: InstanceType<typeof GoalContribution>
) => {
  const data = contribution.toObject();

  const { amountPaise, ...rest } = data;

  return {
    ...rest,
    amount: fromPaise(amountPaise),
  };
};

// POST /goals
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
      targetAmountPaise: toPaise(targetAmount),
      deadline,
    });

    res.status(201).json({
      success: true,
      message: "Savings goal created successfully",
      data: { goal: serializeGoal(goal) },
    });
  } catch (error: unknown) {
    console.error("Create goal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create savings goal",
    });
  }
};

// GET /goals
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
      ...serializeGoal(goal),
      ...getGoalProgress(
        goal.currentAmountPaise,
        goal.targetAmountPaise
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

// GET /goals/:id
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
        goal: serializeGoal(goal),
        ...getGoalProgress(
          goal.currentAmountPaise,
          goal.targetAmountPaise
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

// PATCH /goals/:id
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
      const targetAmountPaise = toPaise(updates.targetAmount);

      if (targetAmountPaise <= goal.currentAmountPaise) {
        res.status(400).json({
          success: false,
          message: "Target amount must be greater than current savings",
        });
        return;
      }

      goal.targetAmountPaise = targetAmountPaise;
    }

    if (updates.status === "cancelled") {
      goal.status = "cancelled";
    }

    if (updates.name !== undefined) {
      goal.name = updates.name;
    }

    if (updates.description !== undefined) {
      goal.description = updates.description;
    }

    if (updates.deadline !== undefined) {
      goal.deadline = updates.deadline;
    }

    await goal.save();

    res.status(200).json({
      success: true,
      message: "Savings goal updated successfully",
      data: {
        goal: {
          ...serializeGoal(goal),
          ...getGoalProgress(
            goal.currentAmountPaise,
            goal.targetAmountPaise
          ),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Update goal error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update savings goal",
    });
  }
};

// DELETE /goals/:id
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

// POST /goals/:id/contributions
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
    const amountPaise = toPaise(amount);

    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      // Update the goal balance atomically in paise.
      const goal = await SavingsGoal.findOneAndUpdate(
        {
          _id: id,
          user: req.user!._id,
          status: "active",
        },
        [
          {
            $set: {
              currentAmountPaise: {
                $add: ["$currentAmountPaise", amountPaise],
              },
              status: {
                $cond: [
                  {
                    $gte: [
                      {
                        $add: [
                          "$currentAmountPaise",
                          amountPaise,
                        ],
                      },
                      "$targetAmountPaise",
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
          session,
        }
      );

      if (!goal) {
        await session.abortTransaction();

        res.status(404).json({
          success: false,
          message: "Active savings goal not found",
        });
        return;
      }

      // Create the contribution record in the same transaction.
      const contribution = new GoalContribution({
        user: req.user!._id,
        goal: goal._id,
        amountPaise,
        note,
      });

      await contribution.save({ session });

      await session.commitTransaction();

      res.status(201).json({
        success: true,
        message: "Contribution added successfully",
        data: {
          contribution: serializeContribution(contribution),
          goal: serializeGoal(goal),
          ...getGoalProgress(
            goal.currentAmountPaise,
            goal.targetAmountPaise
          ),
        },
      });
    } catch (error: unknown) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      throw error;
    } finally {
      await session.endSession();
    }
  } catch (error: unknown) {
    console.error("Add contribution error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add contribution",
    });
  }
};

// GET /goals/:id/contributions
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

    const filter = {
      goal: goal._id,
      user: req.user!._id,
    };

    const [contributions, total] = await Promise.all([
      GoalContribution.find(filter)
        .sort({ contributedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      GoalContribution.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        contributions: contributions.map(serializeContribution),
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
