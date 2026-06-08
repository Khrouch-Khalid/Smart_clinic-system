import type { Request, Response } from "express";
import * as service from "./settings.service";

export async function getSettings(_req: Request, res: Response) {
  res.json(await service.getSettings());
}

export async function updateSettings(req: Request, res: Response) {
  try {
    const { defaultConsultationFee, defaultSlotMinutes, ...rest } = req.body;
    const result = await service.updateSettings({
      ...rest,
      ...(defaultConsultationFee !== undefined && {
        defaultConsultationFee: defaultConsultationFee === "" ? null : Number(defaultConsultationFee),
      }),
      ...(defaultSlotMinutes !== undefined && {
        defaultSlotMinutes: Number(defaultSlotMinutes),
      }),
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? "Failed to update settings" });
  }
}
