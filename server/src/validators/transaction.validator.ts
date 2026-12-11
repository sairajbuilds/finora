import { z } from "zod";

const transactionTypeSchema = z.enum(["income", "expense"]);

const moneyAmountSchema = z
  .number()
  .positive()
  .refine(
    (amount) =>
      Number.isSafeInteger(Math.round(amount * 100)) &&
      Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001,
    {
      message: "Amount must have at most two decimal places",
    }
  );

export const createTransactionSchema = z.object({
  type: transactionTypeSchema,
  title: z.string().trim().min(2).max(100),
  amount: moneyAmountSchema,
  category: z.string().trim().min(1).max(40),
  description: z.string().trim().max(500).optional(),
  date: z.coerce.date().optional(),
});

export const updateTransactionSchema = z.object({
  type: transactionTypeSchema.optional(),
  title: z.string().trim().min(2).max(100).optional(),
  amount: moneyAmountSchema.optional(),
  category: z.string().trim().min(1).max(40).optional(),
  description: z.string().trim().max(500).optional(),
  date: z.coerce.date().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided",
  }
);

export const transactionQuerySchema = z.object({
  type: transactionTypeSchema.optional(),
  category: z.string().trim().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["newest", "oldest", "highest", "lowest"]).default("newest"),
}).refine(
  (data) =>
    !data.startDate ||
    !data.endDate ||
    data.startDate <= data.endDate,
  {
    message: "Start date cannot be after end date",
    path: ["startDate"],
  }
);

export type CreateTransactionInput = z.infer<
  typeof createTransactionSchema
>;

export type UpdateTransactionInput = z.infer<
  typeof updateTransactionSchema
>;

export type TransactionQueryInput = z.infer<
  typeof transactionQuerySchema
>;
