import type { Request, Response } from "express";
import { createAppointmentSchema, guestBookingSchema, updateStatusSchema, rescheduleSchema } from "./appointments.schema";
import * as service from "./appointments.service";
import { zodMessage } from "../../lib/zodError";

export async function createAppointment(req: Request, res: Response) {
  const parsed = createAppointmentSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const result = await service.createAppointment(parsed.data, req.user?.userId);
    res.status(201).json(result);
  } catch (err: any) { res.status(409).json({ error: err.message }); }
}

export async function guestBooking(req: Request, res: Response) {
  const parsed = guestBookingSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const result = await service.guestBooking(parsed.data);
    res.status(201).json(result);
  } catch (err: any) { res.status(409).json({ error: err.message }); }
}

export async function getAllAppointments(req: Request, res: Response) {
  const { doctorId, patientId, date, dateFrom, dateTo, status } = req.query;
  const results = await service.getAllAppointments({
    ...(typeof doctorId  === "string" && { doctorId }),
    ...(typeof patientId === "string" && { patientId }),
    ...(typeof date      === "string" && { date }),
    ...(typeof dateFrom  === "string" && { dateFrom }),
    ...(typeof dateTo    === "string" && { dateTo }),
    ...(typeof status    === "string" && { status }),
  });
  res.json(results);
}

export async function getAppointmentById(req: Request, res: Response) {
  const appt = await service.getAppointmentById(req.params["id"] as string);
  if (!appt) { res.status(404).json({ error: "Appointment not found" }); return; }
  res.json(appt);
}

export async function updateAppointmentStatus(req: Request, res: Response) {
  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const result = await service.updateAppointmentStatus(req.params["id"] as string, parsed.data);
    res.json(result);
  } catch (err: any) { res.status(404).json({ error: err.message }); }
}

export async function rescheduleAppointment(req: Request, res: Response) {
  const parsed = rescheduleSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    const result = await service.rescheduleAppointment(req.params["id"] as string, parsed.data);
    res.json(result);
  } catch (err: any) { res.status(409).json({ error: err.message }); }
}

export async function cancelAppointment(req: Request, res: Response) {
  try {
    await service.cancelAppointment(req.params["id"] as string);
    res.json({ message: "Appointment cancelled" });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
}
