import type { Request, Response } from "express";
import * as service from "./analytics.service";

export async function overview(_req: Request, res: Response) {
  res.json(await service.getOverview());
}

export async function dailyAppointments(req: Request, res: Response) {
  const days = Number(req.query["days"]) || 30;
  res.json(await service.getDailyAppointments(days));
}

export async function dailyRevenue(req: Request, res: Response) {
  const days = Number(req.query["days"]) || 30;
  res.json(await service.getDailyRevenue(days));
}

export async function byStatus(_req: Request, res: Response) {
  res.json(await service.getByStatus());
}

export async function doctorActivity(_req: Request, res: Response) {
  res.json(await service.getDoctorActivity());
}
