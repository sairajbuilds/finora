import { Schema, model, type Document, type Types } from "mongoose";

export type HabitFrequency = "daily" | "weekly" | "monthly";

export interface IHabit extends Document {
  user: Types.ObjectId;
  name: string;
  description?: string;
  frequency: HabitFrequency;
  targetAmount?: number;
  reminderTime?: string | null;
  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const habitSchema = new Schema<IHabit>(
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
    frequency: {
      type: String,
      enum: ["daily", "weekly", "monthly"],
      default: "daily",
      required: true,
    },
    targetAmount: {
      type: Number,
      min: 0,
    },
    reminderTime: {
      type: String,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

habitSchema.index({ user: 1, isActive: 1 });

const Habit = model<IHabit>("Habit", habitSchema);

export default Habit;