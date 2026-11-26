
import { Schema, model, type Document, type Types } from "mongoose";

export type HoldingType = "asset" | "liability";

export type HoldingCategory =
  | "cash"
  | "bank_account"
  | "investment"
  | "property"
  | "vehicle"
  | "other_asset"
  | "loan"
  | "credit_card"
  | "other_liability";

export interface IHolding extends Document {
  user: Types.ObjectId;
  name: string;
  type: HoldingType;
  category: HoldingCategory;
  value: number;
  description?: string;
}

const holdingSchema = new Schema<IHolding>(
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
    type: {
      type: String,
      enum: ["asset", "liability"],
      required: true,
    },
    category: {
      type: String,
      enum: [
        "cash",
        "bank_account",
        "investment",
        "property",
        "vehicle",
        "other_asset",
        "loan",
        "credit_card",
        "other_liability",
      ],
      required: true,
    },
    value: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

holdingSchema.index({ user: 1, type: 1, category: 1 });

const Holding = model<IHolding>("Holding", holdingSchema);

export default Holding;
