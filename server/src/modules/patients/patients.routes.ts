import { Router } from "express";
import * as ctrl from "./patients.controller";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

const router = Router();

// All staff roles can access patients
router.get("/", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.getAllPatients);
router.get("/:id", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), ctrl.getPatientById);
router.post("/", authenticate, authorize("ADMIN", "RECEPTIONIST"), ctrl.createPatient);
router.put("/:id", authenticate, authorize("ADMIN", "RECEPTIONIST"), ctrl.updatePatient);
router.delete("/:id", authenticate, authorize("ADMIN"), ctrl.deletePatient);

export default router;
