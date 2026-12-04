import mongoose, { Schema, type Document } from "mongoose";

export interface IHolding extends Document {
  user: mongoose.Types.ObjectId;
  name: string;
  type: "asset" | "liability";
  category:
    | "cash"
    | "bank_account"
    | "investment"
    | "property"
    | "vehicle"
    | "other_asset"
    | "loan"
    | "credit_card"
    | "other_liability";
  valuePaise: number;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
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
    valuePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Holding value must be a safe integer in paise",
      },
    },
    description: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

holdingSchema.index({ user: 1, type: 1, category: 1 });

const Holding = mongoose.model<IHolding>("Holding", holdingSchema);

export default Holding;