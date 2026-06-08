import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import type { CreateDoctorInput, UpdateDoctorInput, AvailabilityInput } from "./doctors.schema";

export async function createDoctor(input: CreateDoctorInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new Error("Email already in use");

  const hashed = await bcrypt.hash(input.password, 10);

  return prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      password: hashed,
      phone: input.phone ?? null,
      role: "DOCTOR",
      doctorProfile: {
        create: {
          specialization: input.specialization,
          bio: input.bio ?? null,
          consultationFee: input.consultationFee ?? null,
        },
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      doctorProfile: {
        select: { id: true, specialization: true, bio: true, consultationFee: true, isAvailable: true },
      },
    },
  });
}

export async function getAllDoctors() {
  return prisma.doctor.findMany({
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true, isActive: true } },
      availabilities: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function getDoctorById(id: string) {
  return prisma.doctor.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true } },
      availabilities: { orderBy: { dayOfWeek: "asc" } },
      appointments: {
        orderBy: { startsAt: "desc" },
        take: 20,
        include: {
          patient: { select: { id: true, fullName: true, phone: true } },
        },
      },
    },
  });
}

export async function updateDoctor(id: string, input: UpdateDoctorInput) {
  const doctor = await prisma.doctor.findUnique({ where: { id }, include: { user: true } });
  if (!doctor) throw new Error("Doctor not found");

  const { fullName, email, phone, ...doctorFields } = input;

  return prisma.doctor.update({
    where: { id },
    data: {
      ...(doctorFields.specialization && { specialization: doctorFields.specialization }),
      ...(doctorFields.bio !== undefined && { bio: doctorFields.bio }),
      ...(doctorFields.consultationFee !== undefined && { consultationFee: doctorFields.consultationFee }),
      ...(doctorFields.isAvailable !== undefined && { isAvailable: doctorFields.isAvailable }),
      user: {
        update: {
          ...(fullName && { fullName }),
          ...(email && { email }),
          ...(phone !== undefined && { phone }),
        },
      },
    },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true } },
    },
  });
}

export async function deleteDoctor(id: string) {
  const doctor = await prisma.doctor.findUnique({ where: { id } });
  if (!doctor) throw new Error("Doctor not found");

  const appointments = await prisma.appointment.findMany({
    where: { doctorId: id },
    select: { id: true },
  });
  const apptIds = appointments.map(a => a.id);

  await prisma.reminder.deleteMany({ where: { appointmentId: { in: apptIds } } });
  await prisma.invoice.deleteMany({ where: { appointmentId: { in: apptIds } } });
  await prisma.medicalRecord.deleteMany({ where: { doctorId: id } });
  await prisma.appointment.deleteMany({ where: { doctorId: id } });
  await prisma.doctorAvailability.deleteMany({ where: { doctorId: id } });
  await prisma.doctor.delete({ where: { id } });
  await prisma.user.delete({ where: { id: doctor.userId } });
}

// Availability
export async function setAvailability(doctorId: string, input: AvailabilityInput) {
  return prisma.doctorAvailability.upsert({
    where: {
      // upsert by doctorId + dayOfWeek — create unique constraint workaround
      id: (
        await prisma.doctorAvailability.findFirst({
          where: { doctorId, dayOfWeek: input.dayOfWeek },
          select: { id: true },
        })
      )?.id ?? "",
    },
    update: {
      startTime: input.startTime,
      endTime: input.endTime,
      slotMinutes: input.slotMinutes,
      isActive: true,
    },
    create: {
      doctorId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      slotMinutes: input.slotMinutes,
    },
  });
}

export async function deleteAvailability(doctorId: string, dayOfWeek: number) {
  return prisma.doctorAvailability.updateMany({
    where: { doctorId, dayOfWeek },
    data: { isActive: false },
  });
}

export async function getAvailableSlots(doctorId: string, date: string) {
  // Parse at noon local time so UTC offset never shifts the day-of-week
  const dayOfWeek = new Date(`${date}T12:00:00`).getDay();

  const availability = await prisma.doctorAvailability.findFirst({
    where: { doctorId, dayOfWeek, isActive: true },
  });
  if (!availability) return [];

  const booked = await prisma.appointment.findMany({
    where: {
      doctorId,
      startsAt: { gte: new Date(`${date}T00:00:00`), lt: new Date(`${date}T23:59:59`) },
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startsAt: true, endsAt: true },
  });

  const slots: { start: string; end: string; available: boolean }[] = [];
  const [startH = 0, startM = 0] = availability.startTime.split(":").map(Number);
  const [endH = 0, endM = 0] = availability.endTime.split(":").map(Number);

  let cursor = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (cursor + availability.slotMinutes <= endMinutes) {
    const slotStart = new Date(`${date}T${String(Math.floor(cursor / 60)).padStart(2, "0")}:${String(cursor % 60).padStart(2, "0")}:00`);
    const slotEnd = new Date(slotStart.getTime() + availability.slotMinutes * 60000);

    const isBooked = booked.some(
      (b) => slotStart < b.endsAt && slotEnd > b.startsAt
    );

    slots.push({
      start: slotStart.toISOString(),
      end: slotEnd.toISOString(),
      available: !isBooked,
    });
    cursor += availability.slotMinutes;
  }

  return slots;
}
