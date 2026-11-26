
import { z } from "zod";

export const createFeedbackSchema = z.object({
  type: z.enum(["bug", "feature", "general"]),
  subject: z.string().trim().min(3).max(100),
  message: z.string().trim().min(10).max(2000),
});

export const updateFeedbackStatusSchema = z.object({
  status: z.enum(["pending", "reviewed", "resolved", "dismissed"]),
});

export const feedbackQuerySchema = z.object({
  status: z.enum(["pending", "reviewed", "resolved", "dismissed"]).optional(),
  type: z.enum(["bug", "feature", "general"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateFeedbackInput = z.infer<
  typeof createFeedbackSchema
>;

export type UpdateFeedbackStatusInput = z.infer<
  typeof updateFeedbackStatusSchema
>;

export type FeedbackQueryInput = z.infer<
  typeof feedbackQuerySchema
>;
