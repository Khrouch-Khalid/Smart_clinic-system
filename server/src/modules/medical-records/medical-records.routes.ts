import { Router } from "express";
import * as ctrl from "./medical-records.controller";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

router.post("/", authenticate, authorize("DOCTOR"), ctrl.createMedicalRecord);
router.get("/appointment/:appointmentId", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.getMedicalRecordByAppointment);
router.get("/patient/:patientId", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.getPatientMedicalHistory);
router.put("/:id", authenticate, authorize("DOCTOR"), ctrl.updateMedicalRecord);

export default router;
