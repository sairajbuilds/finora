
import { Schema, model, type Document, type Types } from "mongoose";

export type TransactionType = "income" | "expense";

export interface ITransaction extends Document {
  user: Types.ObjectId;
  type: TransactionType;
  title: string;
  amountPaise: number;
  category: string;
  description?: string;
  date: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },

    title: {
      type: String,
      required: [true, "Transaction title is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be a safe integer in paise",
      },
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: 40,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1, date: -1 });

const Transaction = model<ITransaction>(
  "Transaction",
  transactionSchema
);

export default Transaction;
