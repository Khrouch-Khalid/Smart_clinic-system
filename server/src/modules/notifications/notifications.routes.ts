import { Router } from "express";
import jwt from "jsonwebtoken";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import * as ctrl from "./notifications.controller";
import { addClient } from "./notifications.sse";

const JWT_SECRET = process.env.JWT_SECRET || "changeme";
const router = Router();

router.get("/", authenticate, authorize("ADMIN", "RECEPTIONIST"), ctrl.getNotifications);

// SSE stream — EventSource can't send headers, so JWT comes as ?token=
router.get("/stream", (req, res) => {
  const token = req.query["token"] as string | undefined;
  if (!token) { res.status(401).end(); return; }
  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    res.status(401).end();
    return;
  }
  addClient(res);
});

export default router;
