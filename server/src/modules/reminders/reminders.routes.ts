import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { sendWhatsAppReminder, sendUpcomingReminders } from "./reminders.service";

const router = Router();

// Manually send a reminder for a specific appointment (for testing / manual trigger)
router.post("/send/:appointmentId", authenticate, authorize("ADMIN", "RECEPTIONIST"), async (req, res) => {
  try {
    await sendWhatsAppReminder(req.params["appointmentId"] as string);
    res.json({ message: "Reminder sent" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Manually trigger the cron job logic (admin only)
router.post("/send-upcoming", authenticate, authorize("ADMIN"), async (_req, res) => {
  try {
    const count = await sendUpcomingReminders();
    res.json({ message: `Sent ${count} reminder(s)` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
