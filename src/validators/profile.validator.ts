
import { z } from "zod";

const monthlyIncomeSchema = z
  .number()
  .min(0)
  .refine(
    (amount) =>
      Number.isSafeInteger(Math.round(amount * 100)) &&
      Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001,
    {
      message: "Monthly income must have at most two decimal places",
    }
  );

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(50).optional(),
    monthlyIncome: monthlyIncomeSchema.optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided" }
  );

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
  })
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must differ from current password",
      path: ["newPassword"],
    }
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
