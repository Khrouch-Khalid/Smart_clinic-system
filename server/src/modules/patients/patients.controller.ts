import type { Request, Response } from "express";
import { createPatientSchema, updatePatientSchema } from "./patients.schema";
import * as service from "./patients.service";
import { zodMessage } from "../../lib/zodError";

export async function createPatient(req: Request, res: Response) {
  const parsed = createPatientSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const patient = await service.createPatient(parsed.data);
    res.status(201).json(patient);
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? 'Failed to create patient' });
  }
}

export async function getAllPatients(req: Request, res: Response) {
  const search = typeof req.query["search"] === "string" ? req.query["search"] : undefined;
  const patients = await service.getAllPatients(search);
  res.json(patients);
}

export async function getPatientById(req: Request, res: Response) {
  const patient = await service.getPatientById(req.params["id"] as string);
  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }
  res.json(patient);
}

export async function deletePatient(req: Request, res: Response) {
  try {
    await service.deletePatient(req.params["id"] as string);
    res.json({ message: "Patient deleted" });
  } catch (err: any) { res.status(404).json({ error: err.message }); }
}

export async function updatePatient(req: Request, res: Response) {
  const parsed = updatePatientSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const patient = await service.updatePatient(req.params["id"] as string, parsed.data);
    res.json(patient);
  } catch (err: any) { res.status(404).json({ error: err.message }); }
}
