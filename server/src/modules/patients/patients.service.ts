import { prisma } from "../../lib/prisma";
import type { CreatePatientInput, UpdatePatientInput } from "./patients.schema";

export async function createPatient(input: CreatePatientInput) {
  return prisma.patient.create({
    data: {
      fullName: input.fullName,
      phone: input.phone,
      email: input.email ?? null,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
      gender: input.gender ?? null,
      address: input.address ?? null,
    },
  });
}

export async function getAllPatients(search?: string) {
  return prisma.patient.findMany({
    where: search
      ? {
          OR: [
            { fullName: { contains: search, mode: "insensitive" } },
            { phone: { contains: search } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { appointments: true } },
    },
  });
}

export async function getPatientById(id: string) {
  return prisma.patient.findUnique({
    where: { id },
    include: {
      appointments: {
        orderBy: { startsAt: "desc" },
        take: 10,
        include: { doctor: { include: { user: { select: { fullName: true } } } } },
      },
      medicalRecords: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          appointment: { select: { startsAt: true, reason: true } },
          doctor: { include: { user: { select: { fullName: true } } } },
        },
      },
    },
  });
}

export async function deletePatient(id: string) {
  const patient = await prisma.patient.findUnique({ where: { id } });
  if (!patient) throw new Error("Patient not found");

  const appointments = await prisma.appointment.findMany({
    where: { patientId: id },
    select: { id: true },
  });
  const apptIds = appointments.map(a => a.id);

  await prisma.reminder.deleteMany({ where: { appointmentId: { in: apptIds } } });
  await prisma.invoice.deleteMany({ where: { appointmentId: { in: apptIds } } });
  await prisma.medicalRecord.deleteMany({ where: { patientId: id } });
  await prisma.appointment.deleteMany({ where: { patientId: id } });
  await prisma.patient.delete({ where: { id } });
}

export async function updatePatient(id: string, input: UpdatePatientInput) {
  const patient = await prisma.patient.findUnique({ where: { id } });
  if (!patient) throw new Error("Patient not found");

  return prisma.patient.update({
    where: { id },
    data: {
      ...(input.fullName && { fullName: input.fullName }),
      ...(input.phone && { phone: input.phone }),
      ...(input.email !== undefined && { email: input.email ?? null }),
      ...(input.dateOfBirth !== undefined && { dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null }),
      ...(input.gender !== undefined && { gender: input.gender ?? null }),
      ...(input.address !== undefined && { address: input.address ?? null }),
    },
  });
}
