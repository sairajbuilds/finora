
import { z } from "zod";

const holdingTypeSchema = z.enum(["asset", "liability"]);

const holdingCategorySchema = z.enum([
  "cash",
  "bank_account",
  "investment",
  "property",
  "vehicle",
  "other_asset",
  "loan",
  "credit_card",
  "other_liability",
]);

const moneyAmountSchema = z
  .number()
  .nonnegative()
  .refine(
    (amount) =>
      Number.isSafeInteger(Math.round(amount * 100)) &&
      Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001,
    {
      message: "Amount must have at most two decimal places",
    }
  );

export const createHoldingSchema = z.object({
  name: z.string().trim().min(2).max(100),
  type: holdingTypeSchema,
  category: holdingCategorySchema,
  value: moneyAmountSchema,
  description: z.string().trim().max(500).optional(),
}).refine(
  (data) => {
    const assetCategories = [
      "cash",
      "bank_account",
      "investment",
      "property",
      "vehicle",
      "other_asset",
    ];

    return data.type === "asset"
      ? assetCategories.includes(data.category)
      : !assetCategories.includes(data.category);
  },
  {
    message: "Category does not match holding type",
    path: ["category"],
  }
);

export const updateHoldingSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  category: holdingCategorySchema.optional(),
  value: moneyAmountSchema,
  description: z.string().trim().max(500).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

export const holdingQuerySchema = z.object({
  type: holdingTypeSchema.optional(),
  category: holdingCategorySchema.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateHoldingInput = z.infer<typeof createHoldingSchema>;
export type UpdateHoldingInput = z.infer<typeof updateHoldingSchema>;
export type HoldingQueryInput = z.infer<typeof holdingQuerySchema>;
