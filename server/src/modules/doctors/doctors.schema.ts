import { z } from "zod";

export const createDoctorSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
  specialization: z.string().min(2),
  bio: z.string().optional(),
  consultationFee: z.number().positive().optional(),
});

export const updateDoctorSchema = z.object({
  fullName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  specialization: z.string().min(2).optional(),
  bio: z.string().optional(),
  consultationFee: z.number().positive().optional(),
  isAvailable: z.boolean().optional(),
});

export const availabilitySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Format HH:MM"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Format HH:MM"),
  slotMinutes: z.number().int().min(10).max(120).default(30),
});

export type CreateDoctorInput = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorInput = z.infer<typeof updateDoctorSchema>;
export type AvailabilityInput = z.infer<typeof availabilitySchema>;
