
import { z } from "zod";

export const adminUserQuerySchema = z.object({
  search: z.string().trim().optional(),
  role: z.enum(["user", "admin"]).optional(),
  isActive: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type AdminUserQueryInput = z.infer<
  typeof adminUserQuerySchema
>;

export type UpdateUserStatusInput = z.infer<
  typeof updateUserStatusSchema
>;
