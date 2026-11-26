
import type { RequestHandler } from "express";
import { Types } from "mongoose";
import {
  transactionQuerySchema,
} from "../validators/transaction.validator.js";

import Transaction, {
  type ITransaction,
  type TransactionType,
} from "../models/Transaction.js";

import type {
  CreateTransactionInput,
  UpdateTransactionInput,
  TransactionQueryInput,
} from "../validators/transaction.validator.js";

// CREATE TRANSACTION
export const createTransaction: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const data = req.body as CreateTransactionInput;

    const transaction = await Transaction.create({
      ...data,
      user: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Transaction created successfully",
      data: { transaction },
    });
  } catch (error: unknown) {
    console.error("Create transaction error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create transaction",
    });
  }
};

// GET ALL TRANSACTIONS
export const getTransactions: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const parsed = transactionQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.issues,
      });
      return;
    }

    const {
      type,
      category,
      startDate,
      endDate,
      page,
      limit,
      sort,
    } = parsed.data as TransactionQueryInput;

    const filter: {
        user: Types.ObjectId;
        type?: "income" | "expense";
        category?: string;
        date?: {
        $gte?: Date;
        $lte?: Date;
    };
} = {
  user: req.user._id,
};

    if (type) filter.type = type;
    if (category) filter.category = category;

    if (startDate || endDate) {
      filter.date = {};

      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }

    const sortOptions: Record<string, 1 | -1> = {
      newest: -1,
      oldest: 1,
      highest: -1,
      lowest: 1,
    };

    const sortField = sort === "highest" || sort === "lowest"
      ? "amount"
      : "date";

    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ [sortField]: sortOptions[sort] })
        .skip(skip)
        .limit(limit),

      Transaction.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        transactions,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Get transactions error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve transactions",
    });
  }
};

// GET SINGLE TRANSACTION
export const getTransaction: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const id = req.params.id;

if (typeof id !== "string") {
  res.status(400).json({
    success: false,
    message: "Invalid transaction ID",
  });
  return;
}

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid transaction ID",
      });
      return;
    }

    const transaction = await Transaction.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!transaction) {
      res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { transaction },
    });
  } catch (error: unknown) {
    console.error("Get transaction error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve transaction",
    });
  }
};

// UPDATE TRANSACTION
export const updateTransaction: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const id = req.params.id;

if (typeof id !== "string") {
  res.status(400).json({
    success: false,
    message: "Invalid transaction ID",
  });
  return;
}

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid transaction ID",
      });
      return;
    }

    const data = req.body as UpdateTransactionInput;

    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
      },
      data,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!transaction) {
      res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Transaction updated successfully",
      data: { transaction },
    });
  } catch (error: unknown) {
    console.error("Update transaction error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update transaction",
    });
  }
};

// DELETE TRANSACTION
export const deleteTransaction: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const id = req.params.id;

if (typeof id !== "string") {
  res.status(400).json({
    success: false,
    message: "Invalid transaction ID",
  });
  return;
}

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid transaction ID",
      });
      return;
    }

    const transaction = await Transaction.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!transaction) {
      res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Transaction deleted successfully",
    });
  } catch (error: unknown) {
    console.error("Delete transaction error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete transaction",
    });
  }
};

// GET TRANSACTION SUMMARY
export const getTransactionSummary: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const summary = await Transaction.aggregate<{
      _id: TransactionType;
      total: number;
      count: number;
    }>([
      {
        $match: {
          user: req.user._id,
        },
      },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]);

    const income = summary.find((item) => item._id === "income");
    const expense = summary.find((item) => item._id === "expense");

    const totalIncome = income?.total ?? 0;
    const totalExpenses = expense?.total ?? 0;

    res.status(200).json({
      success: true,
      data: {
        totalIncome,
        totalExpenses,
        netCashFlow: totalIncome - totalExpenses,
        transactionCount: (income?.count ?? 0) + (expense?.count ?? 0),
      },
    });
  } catch (error: unknown) {
    console.error("Transaction summary error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to calculate transaction summary",
    });
  }
};
