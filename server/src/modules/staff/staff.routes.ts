import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { createStaffSchema, resetPasswordSchema } from "./staff.schema";
import * as service from "./staff.service";
import { zodMessage } from "../../lib/zodError";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.get("/", async (_req, res) => {
  res.json(await service.getAllStaff());
});

router.post("/", async (req, res) => {
  const parsed = createStaffSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    res.status(201).json(await service.createStaffMember(parsed.data));
  } catch (err: any) {
    res.status(409).json({ error: err.message });
  }
});

router.patch("/:id/toggle", async (req, res) => {
  try {
    res.json(await service.toggleStaffActive(req.params["id"] as string));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.patch("/:id/reset-password", async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: zodMessage(parsed.error) }); return; }
  try {
    res.json(await service.resetPassword(req.params["id"] as string, parsed.data));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
