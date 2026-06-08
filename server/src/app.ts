import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { prisma } from "./lib/prisma";
import authRoutes from "./modules/auth/auth.routes";
import doctorRoutes from "./modules/doctors/doctors.routes";
import patientRoutes from "./modules/patients/patients.routes";
import appointmentRoutes from "./modules/appointments/appointments.routes";
import medicalRecordRoutes from "./modules/medical-records/medical-records.routes";
import reminderRoutes from "./modules/reminders/reminders.routes";
import analyticsRoutes from "./modules/analytics/analytics.routes";
import notificationRoutes from "./modules/notifications/notifications.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import invoiceRoutes from "./modules/invoices/invoices.routes";
import aiRoutes from "./modules/ai/ai.routes";
import staffRoutes from "./modules/staff/staff.routes";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || true,
  credentials: true,
}));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "Smart Clinic API is running" });
});

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(500).json({ status: "error", database: "disconnected" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/medical-records", medicalRecordRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/staff", staffRoutes);

// Global error handler — must be last middleware
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Error]', err);
  res.status(err.status ?? 500).json({ error: err.message ?? 'Internal server error' });
});

export default app;
