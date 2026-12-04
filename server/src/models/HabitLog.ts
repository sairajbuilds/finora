
import { Schema, model, type Document, type Types } from "mongoose";

export interface IHabitLog extends Document {
  user: Types.ObjectId;
  habit: Types.ObjectId;
  completedAt: Date;
  periodKey: string;
  note?: string;
}

const habitLogSchema = new Schema<IHabitLog>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    habit: {
      type: Schema.Types.ObjectId,
      ref: "Habit",
      required: true,
    },

    completedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    periodKey: {
      type: String,
      required: true,
    },

    note: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent multiple completions within the same scheduled period
habitLogSchema.index(
  { user: 1, habit: 1, periodKey: 1 },
  { unique: true }
);

habitLogSchema.index({ user: 1, completedAt: -1 });

const HabitLog = model<IHabitLog>("HabitLog", habitLogSchema);

export default HabitLog;
