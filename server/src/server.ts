import "dotenv/config";
import app from "./app";
import { startReminderCron } from "./modules/reminders/reminders.cron";

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startReminderCron();
});