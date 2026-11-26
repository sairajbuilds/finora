
import { z } from "zod";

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

export const createGoalSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  targetAmount: moneyAmountSchema,
  deadline: z.coerce.date().optional(),
});

export const updateGoalSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  targetAmount: moneyAmountSchema.optional(),
  deadline: z.coerce.date().optional(),
  status: z.enum(["active", "cancelled"]).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

export const contributionSchema = z.object({
  amount: moneyAmountSchema,
  note: z.string().trim().max(300).optional(),
});

export const contributionQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
export type ContributionInput = z.infer<typeof contributionSchema>;
export type ContributionQueryInput = z.infer<
  typeof contributionQuerySchema
>;
