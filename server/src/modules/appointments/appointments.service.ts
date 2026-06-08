import { prisma } from "../../lib/prisma";
import type { CreateAppointmentInput, GuestBookingInput, UpdateStatusInput, RescheduleInput } from "./appointments.schema";
import { sendBookingConfirmation } from "../reminders/reminders.service";
import { broadcast } from "../notifications/notifications.sse";

async function checkSlotAvailable(doctorId: string, startsAt: Date, endsAt: Date, excludeId?: string) {
  const conflict = await prisma.appointment.findFirst({
    where: {
      doctorId,
      ...(excludeId && { id: { not: excludeId } }),
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
      OR: [{ startsAt: { lt: endsAt }, endsAt: { gt: startsAt } }],
    },
  });
  return !conflict;
}

async function getSlotDuration(doctorId: string, startsAt: Date): Promise<number> {
  const dayOfWeek = startsAt.getDay();
  const availability = await prisma.doctorAvailability.findFirst({
    where: { doctorId, dayOfWeek, isActive: true },
  });
  return availability?.slotMinutes ?? 30;
}

export async function createAppointment(input: CreateAppointmentInput, createdById?: string) {
  const startsAt = new Date(input.startsAt);
  const slotMinutes = await getSlotDuration(input.doctorId, startsAt);
  const endsAt = new Date(startsAt.getTime() + slotMinutes * 60000);

  const available = await checkSlotAvailable(input.doctorId, startsAt, endsAt);
  if (!available) throw new Error("This time slot is already booked");

  const appointment = await prisma.appointment.create({
    data: {
      patientId: input.patientId,
      doctorId: input.doctorId,
      createdById: createdById ?? null,
      startsAt,
      endsAt,
      reason: input.reason ?? null,
    },
    include: {
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: { include: { user: { select: { fullName: true } } } },
    },
  });

  broadcast("new_appointment", {
    id:          appointment.id,
    patientName: appointment.patient.fullName,
    doctorName:  appointment.doctor.user.fullName,
    startsAt:    appointment.startsAt,
  });

  // Fire-and-forget — booking succeeds regardless of WhatsApp status
  sendBookingConfirmation(appointment.id).catch(() => {});

  return appointment;
}

export async function guestBooking(input: GuestBookingInput) {
  const startsAt = new Date(input.startsAt);
  const slotMinutes = await getSlotDuration(input.doctorId, startsAt);
  const endsAt = new Date(startsAt.getTime() + slotMinutes * 60000);

  const available = await checkSlotAvailable(input.doctorId, startsAt, endsAt);
  if (!available) throw new Error("This time slot is already booked");

  // Find or create patient by phone
  let patient = await prisma.patient.findFirst({ where: { phone: input.phone } });
  if (!patient) {
    patient = await prisma.patient.create({
      data: { fullName: input.fullName, phone: input.phone, email: input.email ?? null },
    });
  }

  const guestAppt = await prisma.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: input.doctorId,
      startsAt,
      endsAt,
      reason: input.reason ?? null,
    },
    include: {
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: { include: { user: { select: { fullName: true } } } },
    },
  });

  broadcast("new_appointment", {
    id:          guestAppt.id,
    patientName: guestAppt.patient.fullName,
    doctorName:  guestAppt.doctor.user.fullName,
    startsAt:    guestAppt.startsAt,
  });

  sendBookingConfirmation(guestAppt.id).catch(() => {});

  return guestAppt;
}

export async function getAllAppointments(filters: {
  doctorId?: string;
  patientId?: string;
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
}) {
  const { doctorId, patientId, date, dateFrom, dateTo, status } = filters;

  return prisma.appointment.findMany({
    where: {
      ...(doctorId && { doctorId }),
      ...(patientId && { patientId }),
      ...(status && { status: status as any }),
      ...(date && {
        startsAt: {
          gte: new Date(`${date}T00:00:00`),
          lt:  new Date(`${date}T23:59:59`),
        },
      }),
      ...(!date && dateFrom && dateTo && {
        startsAt: {
          gte: new Date(`${dateFrom}T00:00:00`),
          lte: new Date(`${dateTo}T23:59:59`),
        },
      }),
    },
    orderBy: { startsAt: "asc" },
    include: {
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: { include: { user: { select: { fullName: true } } } },
      reminders: { orderBy: { createdAt: "desc" }, take: 1 },
      medicalRecord: { select: { id: true } },
      invoice: { select: { id: true, status: true, amount: true, currency: true } },
    },
  });
}

export async function getAppointmentById(id: string) {
  return prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: true,
      doctor: { include: { user: { select: { fullName: true, email: true, phone: true } } } },
      medicalRecord: true,
      reminders: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function updateAppointmentStatus(id: string, input: UpdateStatusInput) {
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment) throw new Error("Appointment not found");

  const updated = await prisma.appointment.update({
    where: { id },
    data: { status: input.status },
    include: {
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor: { include: { user: { select: { fullName: true } } } },
    },
  });

  broadcast("status_changed", {
    id:          updated.id,
    status:      updated.status,
    patientName: updated.patient.fullName,
    doctorName:  updated.doctor.user.fullName,
    startsAt:    updated.startsAt,
  });

  return updated;
}

export async function rescheduleAppointment(id: string, input: RescheduleInput) {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: { select: { fullName: true } },
      doctor:  { include: { user: { select: { fullName: true } } } },
    },
  });
  if (!appointment) throw new Error("Appointment not found");
  if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(appointment.status)) {
    throw new Error("Cannot reschedule a completed or cancelled appointment");
  }

  const startsAt = new Date(input.startsAt);
  const slotMinutes = await getSlotDuration(appointment.doctorId, startsAt);
  const endsAt = new Date(startsAt.getTime() + slotMinutes * 60000);

  const available = await checkSlotAvailable(appointment.doctorId, startsAt, endsAt, id);
  if (!available) throw new Error("This time slot is already booked");

  const updated = await prisma.appointment.update({
    where: { id },
    data: { startsAt, endsAt },
    include: {
      patient: { select: { id: true, fullName: true, phone: true } },
      doctor:  { include: { user: { select: { fullName: true } } } },
    },
  });

  broadcast("appointment_rescheduled", {
    id:          updated.id,
    patientName: updated.patient.fullName,
    doctorName:  updated.doctor.user.fullName,
    startsAt:    updated.startsAt,
  });

  return updated;
}

export async function cancelAppointment(id: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: { select: { fullName: true } },
      doctor:  { include: { user: { select: { fullName: true } } } },
    },
  });
  if (!appointment) throw new Error("Appointment not found");
  if (["COMPLETED", "CANCELLED"].includes(appointment.status)) {
    throw new Error("Cannot cancel a completed or already cancelled appointment");
  }

  const cancelled = await prisma.appointment.update({
    where: { id },
    data: { status: "CANCELLED" },
  });

  broadcast("appointment_cancelled", {
    id:          cancelled.id,
    patientName: appointment.patient.fullName,
    doctorName:  appointment.doctor.user.fullName,
    startsAt:    appointment.startsAt,
  });

  return cancelled;
}
