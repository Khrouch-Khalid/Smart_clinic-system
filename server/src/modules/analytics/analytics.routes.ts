import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import * as ctrl from "./analytics.controller";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.get("/overview",             ctrl.overview);
router.get("/appointments-daily",   ctrl.dailyAppointments);
router.get("/revenue-daily",        ctrl.dailyRevenue);
router.get("/by-status",            ctrl.byStatus);
router.get("/doctor-activity",      ctrl.doctorActivity);

export default router;
