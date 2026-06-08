import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { updateSettingsSchema } from "./settings.schema";
import * as ctrl from "./settings.controller";

const router = Router();

router.get("/",  ctrl.getSettings);
router.put("/",  authenticate, authorize("ADMIN"), validate(updateSettingsSchema), ctrl.updateSettings);

export default router;
