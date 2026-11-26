import mongoose, { Schema, type Document } from "mongoose";

export interface INetWorthSnapshot extends Document {
  user: mongoose.Types.ObjectId;
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number;
  netWorthPaise: number;
  snapshotDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const netWorthSnapshotSchema = new Schema<INetWorthSnapshot>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    totalAssetsPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total assets must be a safe integer in paise",
      },
    },
    totalLiabilitiesPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total liabilities must be a safe integer in paise",
      },
    },
    netWorthPaise: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Net worth must be a safe integer in paise",
      },
    },
    snapshotDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

netWorthSnapshotSchema.index({ user: 1, snapshotDate: -1 });

const NetWorthSnapshot = mongoose.model<INetWorthSnapshot>(
  "NetWorthSnapshot",
  netWorthSnapshotSchema
);

export default NetWorthSnapshot;