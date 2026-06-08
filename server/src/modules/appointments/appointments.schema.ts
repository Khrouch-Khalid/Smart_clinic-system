import { z } from "zod";

export const createAppointmentSchema = z.object({
  patientId: z.string().uuid(),
  doctorId: z.string().uuid(),
  startsAt: z.string().datetime(),
  reason: z.string().optional(),
});

// Guest booking from the public landing page — creates patient + appointment together
export const guestBookingSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(6),
  email: z.string().email().optional(),
  doctorId: z.string().uuid(),
  startsAt: z.string().datetime(),
  reason: z.string().optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "CHECKED_IN", "IN_CONSULTATION", "COMPLETED", "CANCELLED", "NO_SHOW"]),
});

export const rescheduleSchema = z.object({
  startsAt: z.string().datetime(),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type GuestBookingInput = z.infer<typeof guestBookingSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type RescheduleInput = z.infer<typeof rescheduleSchema>;
