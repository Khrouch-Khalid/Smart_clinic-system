import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { suggestMedicalRecord } from "./ai.service";
import { voiceQuery } from "./ai.voice.service";

const router = Router();

const suggestRecordSchema = z.object({
  symptoms:      z.string().min(1, "symptoms are required"),
  reason:        z.string().optional(),
  patientAge:    z.number().int().min(0).max(150).optional(),
  patientGender: z.enum(["MALE", "FEMALE"]).optional(),
  language:      z.enum(["ar", "en", "fr"]).optional(),
});

const voiceQuerySchema = z.object({
  query:    z.string().min(1, "query is required"),
  language: z.enum(["ar", "en"]).optional(),
});

router.post(
  "/suggest-record",
  authenticate,
  authorize("DOCTOR", "ADMIN"),
  validate(suggestRecordSchema),
  async (req, res) => {
    try {
      const { symptoms, reason, patientAge, patientGender, language } = req.body;
      const result = await suggestMedicalRecord({ symptoms, reason, patientAge, patientGender, language });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  "/voice-query",
  authenticate,
  validate(voiceQuerySchema),
  async (req, res) => {
    try {
      const { query, language } = req.body;
      const answer = await voiceQuery(query, language ?? "en");
      res.json({ answer });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
