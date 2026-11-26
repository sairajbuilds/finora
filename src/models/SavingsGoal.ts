import mongoose, { Schema, type Document } from "mongoose";

export interface ISavingsGoal extends Document {
  user: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  targetAmountPaise: number;
  currentAmountPaise: number;
  deadline?: Date;
  status: "active" | "completed" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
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
    },
    description: {
      type: String,
      trim: true,
    },
    targetAmountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Target amount must be a safe integer in paise",
      },
    },
    currentAmountPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Current amount must be a safe integer in paise",
      },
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

const SavingsGoal = mongoose.model<ISavingsGoal>(
  "SavingsGoal",
  savingsGoalSchema
);

export default SavingsGoal;