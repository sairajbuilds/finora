
import { Schema, model, type Document, type Types } from "mongoose";

export type GoalStatus = "active" | "completed" | "cancelled";

export interface ISavingsGoal extends Document {
  user: Types.ObjectId;
  name: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: Date;
  status: GoalStatus;
}

const savingsGoalSchema = new Schema<ISavingsGoal>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    deadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
    },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ user: 1, status: 1, deadline: 1 });

const SavingsGoal = model<ISavingsGoal>(
  "SavingsGoal",
  savingsGoalSchema
);

export default SavingsGoal;
