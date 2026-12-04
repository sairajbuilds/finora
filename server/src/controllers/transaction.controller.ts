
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

import { toPaise, fromPaise } from "../utils/money.js";

// Convert database transaction into API response format.
const serializeTransaction = (transaction: ITransaction) => {
  const { amountPaise, ...rest } = transaction.toObject();

  return {
    ...rest,
    amount: fromPaise(amountPaise),
  };
};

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
    const { amount, ...fields } = data;

    const transaction = await Transaction.create({
      ...fields,
      amountPaise: toPaise(amount),
      user: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Transaction created successfully",
      data: {
        transaction: serializeTransaction(transaction),
      },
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

    const sortField =
      sort === "highest" || sort === "lowest"
        ? "amountPaise"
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
        transactions: transactions.map(serializeTransaction),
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

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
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
      data: {
        transaction: serializeTransaction(transaction),
      },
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

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid transaction ID",
      });
      return;
    }

    const data = req.body as UpdateTransactionInput;
    const { amount, ...fields } = data;

    const updates = {
      ...fields,
      ...(amount !== undefined
        ? { amountPaise: toPaise(amount) }
        : {}),
    };

    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
      },
      updates,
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
      data: {
        transaction: serializeTransaction(transaction),
      },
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

    if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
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
      totalPaise: number;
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
          totalPaise: { $sum: "$amountPaise" },
          count: { $sum: 1 },
        },
      },
    ]);

    const income = summary.find((item) => item._id === "income");
    const expense = summary.find((item) => item._id === "expense");

    const totalIncomePaise = income?.totalPaise ?? 0;
    const totalExpensesPaise = expense?.totalPaise ?? 0;

    res.status(200).json({
      success: true,
      data: {
        totalIncome: fromPaise(totalIncomePaise),
        totalExpenses: fromPaise(totalExpensesPaise),
        netCashFlow: fromPaise(
          totalIncomePaise - totalExpensesPaise
        ),
        transactionCount:
          (income?.count ?? 0) + (expense?.count ?? 0),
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


// GET MONTHLY SPENDING REPORT
export const getMonthlySpendingReport: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Not authenticated",
      });
      return;
    }

    const monthParam = req.query.month;
    const month =
      typeof monthParam === "string"
        ? monthParam
        : new Date().toISOString().slice(0, 7);

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      res.status(400).json({
        success: false,
        message: "Month must be in YYYY-MM format",
      });
      return;
    }

    const [year, monthNumber] = month.split("-").map(Number);

    const currentStart = new Date(Date.UTC(year, monthNumber - 1, 1));
    const nextStart = new Date(Date.UTC(year, monthNumber, 1));
    const previousStart = new Date(Date.UTC(year, monthNumber - 2, 1));

    const aggregateMonth = async (start: Date, end: Date) => {
      const results = await Transaction.aggregate<{
        _id: { type: TransactionType; category: string };
        totalPaise: number;
        count: number;
      }>([
        {
          $match: {
            user: req.user!._id,
            date: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: {
              type: "$type",
              category: "$category",
            },
            totalPaise: { $sum: "$amountPaise" },
            count: { $sum: 1 },
          },
        },
      ]);

      const income = results
        .filter((item) => item._id.type === "income")
        .reduce((sum, item) => sum + item.totalPaise, 0);

      const expenses = results
        .filter((item) => item._id.type === "expense")
        .reduce((sum, item) => sum + item.totalPaise, 0);

      const categoryBreakdown = results
        .filter((item) => item._id.type === "expense")
        .map((item) => ({
          category: item._id.category,
          amount: fromPaise(item.totalPaise),
          count: item.count,
        }))
        .sort((a, b) => b.amount - a.amount);

      return {
        income: fromPaise(income),
        expenses: fromPaise(expenses),
        savings: fromPaise(income - expenses),
        transactionCount: results.reduce(
          (sum, item) => sum + item.count,
          0
        ),
        categoryBreakdown,
      };
    };

    const [current, previous] = await Promise.all([
      aggregateMonth(currentStart, nextStart),
      aggregateMonth(previousStart, currentStart),
    ]);

    res.status(200).json({
      success: true,
      data: {
        month,
        current,
        previous,
      },
    });
  } catch (error: unknown) {
    console.error("Monthly spending report error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate monthly spending report",
    });
  }
};
