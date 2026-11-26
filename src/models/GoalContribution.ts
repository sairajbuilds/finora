import mongoose, { Schema, type Document } from "mongoose";

export interface IGoalContribution extends Document {
  user: mongoose.Types.ObjectId;
  goal: mongoose.Types.ObjectId;
  amountPaise: number;
  note?: string;
  contributedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const goalContributionSchema = new Schema<IGoalContribution>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    goal: {
      type: Schema.Types.ObjectId,
      ref: "SavingsGoal",
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Contribution must be a safe integer in paise",
      },
    },
    note: {
      type: String,
      trim: true,
    },
    contributedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

goalContributionSchema.index({ user: 1, goal: 1, contributedAt: -1 });

const GoalContribution = mongoose.model<IGoalContribution>(
  "GoalContribution",
  goalContributionSchema
);

export default GoalContribution;