
import { z } from "zod";

const habitFrequencySchema = z.enum(["daily", "weekly", "monthly"]);

export const createHabitSchema = z.object({
  name: z.string().trim().min(2).max(100),

  description: z.string().trim().max(500).optional(),

  frequency: habitFrequencySchema.default("daily"),

  targetAmount: z.number().nonnegative().optional(),
});

export const updateHabitSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),

  description: z.string().trim().max(500).optional(),

  frequency: habitFrequencySchema.optional(),

  targetAmount: z.number().nonnegative().optional(),

  isActive: z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided",
  }
);

export const completeHabitSchema = z.object({
  note: z.string().trim().max(300).optional(),
});

export const habitQuerySchema = z.object({
  isActive: z.enum(["true", "false"]).optional(),

  frequency: habitFrequencySchema.optional(),

  page: z.coerce.number().int().positive().default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateHabitInput = z.infer<typeof createHabitSchema>;
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>;
export type CompleteHabitInput = z.infer<typeof completeHabitSchema>;
export type HabitQueryInput = z.infer<typeof habitQuerySchema>;
