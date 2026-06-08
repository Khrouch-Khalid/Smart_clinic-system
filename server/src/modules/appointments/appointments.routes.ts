import { Router } from "express";
import * as ctrl from "./appointments.controller";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

// Public — guest booking from landing page (no auth needed)
router.post("/guest", ctrl.guestBooking);

// Staff only
router.get("/", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.getAllAppointments);
router.get("/:id", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.getAppointmentById);
router.post("/", authenticate, authorize("ADMIN", "RECEPTIONIST"), ctrl.createAppointment);
router.patch("/:id/status", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.updateAppointmentStatus);
router.patch("/:id/reschedule", authenticate, authorize("ADMIN", "RECEPTIONIST"), ctrl.rescheduleAppointment);
router.patch("/:id/cancel", authenticate, authorize("ADMIN", "RECEPTIONIST"), ctrl.cancelAppointment);

export default router;
