import type { Request, Response } from "express";
import { createMedicalRecordSchema, updateMedicalRecordSchema } from "./medical-records.schema";
import * as service from "./medical-records.service";
import { zodMessage } from "../../lib/zodError";

export async function createMedicalRecord(req: Request, res: Response) {
  const parsed = createMedicalRecordSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const record = await service.createMedicalRecord(parsed.data, req.user!.userId);
    res.status(201).json(record);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
}

export async function getMedicalRecordByAppointment(req: Request, res: Response) {
  const record = await service.getMedicalRecordByAppointment(req.params["appointmentId"] as string);
  if (!record) { res.status(404).json({ error: "No medical record for this appointment" }); return; }
  res.json(record);
}

export async function getPatientMedicalHistory(req: Request, res: Response) {
  const records = await service.getPatientMedicalHistory(req.params["patientId"] as string);
  res.json(records);
}

export async function updateMedicalRecord(req: Request, res: Response) {
  const parsed = updateMedicalRecordSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const record = await service.updateMedicalRecord(req.params["id"] as string, parsed.data, req.user!.userId);
    res.json(record);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
}
