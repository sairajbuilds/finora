
import { Schema, model, type Document, type Types } from "mongoose";

export type FeedbackType = "bug" | "feature" | "general";

export type FeedbackStatus =
  | "pending"
  | "reviewed"
  | "resolved"
  | "dismissed";

export interface IFeedback extends Document {
  user: Types.ObjectId;
  type: FeedbackType;
  subject: string;
  message: string;
  status: FeedbackStatus;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["bug", "feature", "general"],
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "resolved", "dismissed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ user: 1, createdAt: -1 });
feedbackSchema.index({ status: 1, createdAt: -1 });

const Feedback = model<IFeedback>("Feedback", feedbackSchema);

export default Feedback;
