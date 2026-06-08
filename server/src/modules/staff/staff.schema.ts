import { z } from "zod";

export const createStaffSchema = z.object({
  fullName:        z.string().min(2),
  email:           z.string().email(),
  password:        z.string().min(6),
  phone:           z.string().optional(),
  role:            z.enum(["DOCTOR", "RECEPTIONIST"]),
  // doctor-only fields
  specialization:  z.string().optional(),
  bio:             z.string().optional(),
  consultationFee: z.number().positive().optional(),
});

export const resetPasswordSchema = z.object({
  newPassword: z.string().min(6),
});

export type CreateStaffInput   = z.infer<typeof createStaffSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
