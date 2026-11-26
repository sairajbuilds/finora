
import { Schema, model, type Document, type Types } from "mongoose";

export interface INetWorthSnapshot extends Document {
  user: Types.ObjectId;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  snapshotDate: Date;
}

const netWorthSnapshotSchema = new Schema<INetWorthSnapshot>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    totalAssets: {
      type: Number,
      required: true,
      min: 0,
    },
    totalLiabilities: {
      type: Number,
      required: true,
      min: 0,
    },
    netWorth: {
      type: Number,
      required: true,
    },
    snapshotDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { timestamps: true }
);

netWorthSnapshotSchema.index({ user: 1, snapshotDate: -1 });

const NetWorthSnapshot = model<INetWorthSnapshot>(
  "NetWorthSnapshot",
  netWorthSnapshotSchema
);

export default NetWorthSnapshot;
