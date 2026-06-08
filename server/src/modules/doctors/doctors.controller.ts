import type { Request, Response } from "express";
import { createDoctorSchema, updateDoctorSchema, availabilitySchema } from "./doctors.schema";
import * as service from "./doctors.service";
import { zodMessage } from "../../lib/zodError";

export async function createDoctor(req: Request, res: Response) {
  const parsed = createDoctorSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const doctor = await service.createDoctor(parsed.data);
    res.status(201).json(doctor);
  } catch (err: any) { res.status(409).json({ error: err.message }); }
}

export async function getAllDoctors(_req: Request, res: Response) {
  const doctors = await service.getAllDoctors();
  res.json(doctors);
}

export async function getDoctorById(req: Request, res: Response) {
  const doctor = await service.getDoctorById(req.params["id"] as string);
  if (!doctor) { res.status(404).json({ error: "Doctor not found" }); return; }
  res.json(doctor);
}

export async function updateDoctor(req: Request, res: Response) {
  const parsed = updateDoctorSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const doctor = await service.updateDoctor(req.params["id"] as string, parsed.data);
    res.json(doctor);
  } catch (err: any) { res.status(404).json({ error: err.message }); }
}

export async function deleteDoctor(req: Request, res: Response) {
  try {
    await service.deleteDoctor(req.params["id"] as string);
    res.json({ message: "Doctor deactivated" });
  } catch (err: any) { res.status(404).json({ error: err.message }); }
}

export async function setAvailability(req: Request, res: Response) {
  const parsed = availabilitySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  const result = await service.setAvailability(req.params["id"] as string, parsed.data);
  res.json(result);
}

export async function deleteAvailability(req: Request, res: Response) {
  const day = parseInt(req.params["day"] as string);
  if (isNaN(day) || day < 0 || day > 6) { res.status(400).json({ error: "Invalid day (0–6)" }); return; }
  await service.deleteAvailability(req.params["id"] as string, day);
  res.json({ message: "Availability removed" });
}

export async function getAvailableSlots(req: Request, res: Response) {
  const date = req.query["date"];
  if (!date || typeof date !== "string") { res.status(400).json({ error: "date query param required (YYYY-MM-DD)" }); return; }
  const slots = await service.getAvailableSlots(req.params["id"] as string, date);
  res.json(slots);
}
