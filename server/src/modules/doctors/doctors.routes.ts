import { Router } from "express";
import * as ctrl from "./doctors.controller";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

// Public
router.get("/", ctrl.getAllDoctors);
router.get("/:id", ctrl.getDoctorById);
router.get("/:id/slots", ctrl.getAvailableSlots);

// Admin only
router.post("/", authenticate, authorize("ADMIN"), ctrl.createDoctor);
router.put("/:id", authenticate, authorize("ADMIN"), ctrl.updateDoctor);
router.delete("/:id", authenticate, authorize("ADMIN"), ctrl.deleteDoctor);

// Admin or the doctor themselves
router.post("/:id/availability", authenticate, authorize("ADMIN", "DOCTOR"), ctrl.setAvailability);
router.delete("/:id/availability/:day", authenticate, authorize("ADMIN", "DOCTOR"), ctrl.deleteAvailability);

export default router;
