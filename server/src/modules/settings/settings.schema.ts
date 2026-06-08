import { z } from "zod";

export const updateSettingsSchema = z.object({
  clinicName:            z.string().min(1).optional(),
  phone:                 z.string().nullish(),
  email:                 z.string().email().nullish(),
  address:               z.string().nullish(),
  currency:              z.string().min(1).max(5).optional(),
  defaultConsultationFee: z.union([z.number().nonnegative(), z.literal(""), z.null()]).optional(),
  defaultSlotMinutes:    z.coerce.number().int().min(5).max(120).optional(),
  workdayStart:          z.string().regex(/^\d{2}:\d{2}$/, "Must be HH:MM format").optional(),
  workdayEnd:            z.string().regex(/^\d{2}:\d{2}$/, "Must be HH:MM format").optional(),
});
