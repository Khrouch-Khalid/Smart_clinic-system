import twilio from "twilio";
import { prisma } from "../../lib/prisma";

function getTwilioClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("Twilio credentials not configured");
  return twilio(sid, token);
}

export async function sendWhatsAppReminder(appointmentId: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: true,
      doctor: { include: { user: { select: { fullName: true } } } },
    },
  });

  if (!appointment || !appointment.patient.phone) return;

  const date = appointment.startsAt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const time = appointment.startsAt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const message = `Hello ${appointment.patient.fullName}, this is a reminder for your appointment with Dr. ${appointment.doctor.user.fullName} on ${date} at ${time}. Please arrive 10 minutes early. Reply CANCEL to cancel.`;

  const reminder = await prisma.reminder.create({
    data: {
      appointmentId,
      message,
      status: "PENDING",
    },
  });

  try {
    const client = getTwilioClient();
    await client.messages.create({
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
      to: `whatsapp:${appointment.patient.phone}`,
      body: message,
    });

    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: "SENT", sentAt: new Date() },
    });
  } catch (err: any) {
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: { status: "FAILED", errorMessage: err.message },
    });
  }
}

// Called on appointment creation — sends an instant booking confirmation
export async function sendBookingConfirmation(appointmentId: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: true,
      doctor:  { include: { user: { select: { fullName: true } } } },
    },
  });

  if (!appointment || !appointment.patient.phone) return;

  const settings = await prisma.clinicSettings.findUnique({ where: { id: "default" } });
  const clinicName = settings?.clinicName ?? "Smart Clinic";

  const date = appointment.startsAt.toLocaleDateString("fr-MA", { weekday: "long", day: "numeric", month: "long" });
  const time = appointment.startsAt.toLocaleTimeString("fr-MA", { hour: "2-digit", minute: "2-digit" });
  const message = `✅ Rendez-vous confirmé!\n\nBonjour ${appointment.patient.fullName},\nVotre rendez-vous avec Dr. ${appointment.doctor.user.fullName} est confirmé le ${date} à ${time}.\n\nRépondez ANNULER pour annuler.\n— ${clinicName}`;

  const reminder = await prisma.reminder.create({
    data: { appointmentId, channel: "CONFIRMATION", message, status: "PENDING" },
  });

  try {
    const client = getTwilioClient();
    await client.messages.create({
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
      to:   `whatsapp:${appointment.patient.phone}`,
      body: message,
    });
    await prisma.reminder.update({ where: { id: reminder.id }, data: { status: "SENT", sentAt: new Date() } });
  } catch (err: any) {
    await prisma.reminder.update({ where: { id: reminder.id }, data: { status: "FAILED", errorMessage: err.message } });
  }
}

// Called by cron — sends reminders for appointments starting in ~24 hours
export async function sendUpcomingReminders() {
  const now   = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const in23h = new Date(now.getTime() + 23 * 60 * 60 * 1000);

  const appointments = await prisma.appointment.findMany({
    where: {
      status:   "CONFIRMED",
      startsAt: { gte: in23h, lte: in24h },
      // Only skip if a WHATSAPP reminder (not a confirmation) was already sent
      reminders: { none: { channel: "WHATSAPP", status: "SENT" } },
    },
    select: { id: true },
  });

  for (const appt of appointments) {
    await sendWhatsAppReminder(appt.id);
  }

  return appointments.length;
}
