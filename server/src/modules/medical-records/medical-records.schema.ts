import { z } from "zod";

export const createMedicalRecordSchema = z.object({
  appointmentId: z.string().uuid(),
  symptoms: z.string().optional(),
  diagnosisNotes: z.string().optional(),
  prescription: z.string().optional(),
  additionalNotes: z.string().optional(),
});

export const updateMedicalRecordSchema = createMedicalRecordSchema.omit({ appointmentId: true }).partial();

export type CreateMedicalRecordInput = z.infer<typeof createMedicalRecordSchema>;
export type UpdateMedicalRecordInput = z.infer<typeof updateMedicalRecordSchema>;
