
import { Schema, model, type Document, type Types } from "mongoose";

export interface IGoalContribution extends Document {
  user: Types.ObjectId;
  goal: Types.ObjectId;
  amount: number;
  note?: string;
  contributedAt: Date;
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
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    contributedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { timestamps: true }
);

goalContributionSchema.index({ user: 1, goal: 1, contributedAt: -1 });

const GoalContribution = model<IGoalContribution>(
  "GoalContribution",
  goalContributionSchema
);

export default GoalContribution;
