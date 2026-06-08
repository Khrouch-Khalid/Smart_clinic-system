import type { Request, Response } from "express";
import * as service from "./notifications.service";

export async function getNotifications(_req: Request, res: Response) {
  res.json(await service.getNotifications());
}
