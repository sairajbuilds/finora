
import type { RequestHandler } from "express";
import { Types } from "mongoose";

import Holding, { type IHolding } from "../models/Holding.js";
import NetWorthSnapshot, {
  type INetWorthSnapshot,
} from "../models/NetWorthSnapshot.js";

import {
  holdingQuerySchema,
} from "../validators/wealth.validator.js";

import type {
  CreateHoldingInput,
  UpdateHoldingInput,
  HoldingQueryInput,
} from "../validators/wealth.validator.js";

import { toPaise, fromPaise } from "../utils/money.js";

// Convert stored paise into the existing rupee-based API response.
const serializeHolding = (holding: IHolding) => {
  const data = holding.toObject();
  const { valuePaise, ...rest } = data;

  return {
    ...rest,
    value: fromPaise(valuePaise),
  };
};

const serializeSnapshot = (snapshot: INetWorthSnapshot) => {
  const data = snapshot.toObject();

  const {
    totalAssetsPaise,
    totalLiabilitiesPaise,
    netWorthPaise,
    ...rest
  } = data;

  return {
    ...rest,
    totalAssets: fromPaise(totalAssetsPaise),
    totalLiabilities: fromPaise(totalLiabilitiesPaise),
    netWorth: fromPaise(netWorthPaise),
  };
};

// Calculate everything in integer paise.
const calculateWealth = async (userId: Types.ObjectId) => {
  const holdings = await Holding.find({ user: userId });

  const totalAssetsPaise = holdings
    .filter((holding) => holding.type === "asset")
    .reduce((total, holding) => total + holding.valuePaise, 0);

  const totalLiabilitiesPaise = holdings
    .filter((holding) => holding.type === "liability")
    .reduce((total, holding) => total + holding.valuePaise, 0);

  return {
    totalAssetsPaise,
    totalLiabilitiesPaise,
    netWorthPaise: totalAssetsPaise - totalLiabilitiesPaise,
    holdingsCount: holdings.length,
  };
};

// GET /wealth/overview
export const getWealthOverview: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const overview = await calculateWealth(req.user!._id);

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalAssets: fromPaise(overview.totalAssetsPaise),
          totalLiabilities: fromPaise(overview.totalLiabilitiesPaise),
          netWorth: fromPaise(overview.netWorthPaise),
          holdingsCount: overview.holdingsCount,
        },
      },
    });
  } catch (error: unknown) {
    console.error("Wealth overview error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve wealth overview",
    });
  }
};

// GET /wealth/holdings
export const getHoldings: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const parsed = holdingQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.issues,
      });
      return;
    }

    const { type, category, page, limit } =
      parsed.data as HoldingQueryInput;

    const filter = {
      user: req.user!._id,
      ...(type && { type }),
      ...(category && { category }),
    };

    const [holdings, total] = await Promise.all([
      Holding.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Holding.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        holdings: holdings.map(serializeHolding),
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Get holdings error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve holdings",
    });
  }
};

// POST /wealth/holdings
export const createHolding: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const {
      name,
      type,
      category,
      value,
      description,
    } = req.body as CreateHoldingInput;

    const holding = await Holding.create({
      user: req.user!._id,
      name,
      type,
      category,
      valuePaise: toPaise(value),
      description,
    });

    res.status(201).json({
      success: true,
      message: "Holding created successfully",
      data: { holding: serializeHolding(holding) },
    });
  } catch (error: unknown) {
    console.error("Create holding error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create holding",
    });
  }
};

// PATCH /wealth/holdings/:id
export const updateHolding: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid holding ID",
      });
      return;
    }

    const updates = req.body as UpdateHoldingInput;

    const existingHolding = await Holding.findOne({
      _id: id,
      user: req.user!._id,
    });

    if (!existingHolding) {
      res.status(404).json({
        success: false,
        message: "Holding not found",
      });
      return;
    }

    if (updates.category) {
      const assetCategories = [
        "cash",
        "bank_account",
        "investment",
        "property",
        "vehicle",
        "other_asset",
      ];

      const liabilityCategories = [
        "loan",
        "credit_card",
        "other_liability",
      ];

      const allowedCategories =
        existingHolding.type === "asset"
          ? assetCategories
          : liabilityCategories;

      if (!allowedCategories.includes(updates.category)) {
        res.status(400).json({
          success: false,
          message: `Invalid category for ${existingHolding.type} holding`,
        });
        return;
      }
    }

    const { value, ...otherUpdates } = updates;

    const updateData = {
      ...otherUpdates,
      ...(value !== undefined && {
        valuePaise: toPaise(value),
      }),
    };

    const holding = await Holding.findOneAndUpdate(
      {
        _id: id,
        user: req.user!._id,
      },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!holding) {
      res.status(404).json({
        success: false,
        message: "Holding not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Holding updated successfully",
      data: { holding: serializeHolding(holding) },
    });
  } catch (error: unknown) {
    console.error("Update holding error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update holding",
    });
  }
};

// DELETE /wealth/holdings/:id
export const deleteHolding: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid holding ID",
      });
      return;
    }

    const holding = await Holding.findOneAndDelete({
      _id: id,
      user: req.user!._id,
    });

    if (!holding) {
      res.status(404).json({
        success: false,
        message: "Holding not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Holding deleted successfully",
    });
  } catch (error: unknown) {
    console.error("Delete holding error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete holding",
    });
  }
};

// POST /wealth/snapshots
export const createNetWorthSnapshot: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const overview = await calculateWealth(req.user!._id);

    const snapshot = await NetWorthSnapshot.create({
      user: req.user!._id,
      totalAssetsPaise: overview.totalAssetsPaise,
      totalLiabilitiesPaise: overview.totalLiabilitiesPaise,
      netWorthPaise: overview.netWorthPaise,
      snapshotDate: new Date(),
    });

    res.status(201).json({
      success: true,
      message: "Net-worth snapshot created successfully",
      data: { snapshot: serializeSnapshot(snapshot) },
    });
  } catch (error: unknown) {
    console.error("Create snapshot error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create net-worth snapshot",
    });
  }
};

// GET /wealth/history
export const getNetWorthHistory: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 30;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
      return;
    }

    const filter = { user: req.user!._id };

    const [snapshots, total] = await Promise.all([
      NetWorthSnapshot.find(filter)
        .sort({ snapshotDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      NetWorthSnapshot.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        snapshots: snapshots.map(serializeSnapshot),
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Net-worth history error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve net-worth history",
    });
  }
};
