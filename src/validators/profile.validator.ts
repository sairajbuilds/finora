
import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),
  currency: z.string().length(3).toUpperCase().optional(),
  monthlyIncome: z.number().min(0).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
}).refine(
  (data) => data.currentPassword !== data.newPassword,
  {
    message: "New password must differ from current password",
    path: ["newPassword"],
  }
);

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
