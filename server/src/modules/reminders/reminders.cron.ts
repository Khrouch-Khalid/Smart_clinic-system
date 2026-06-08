import cron from "node-cron";
import { sendUpcomingReminders } from "./reminders.service";

export function startReminderCron() {
  // Runs every hour at minute 0
  cron.schedule("0 * * * *", async () => {
    try {
      const count = await sendUpcomingReminders();
      if (count > 0) console.log(`[reminders] Sent ${count} WhatsApp reminder(s)`);
    } catch (err) {
      console.error("[reminders] Cron error:", err);
    }
  });

  console.log("[reminders] Cron scheduler started");
}
