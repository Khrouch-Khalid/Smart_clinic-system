import { prisma } from "../../lib/prisma";
import type { CreateMedicalRecordInput, UpdateMedicalRecordInput } from "./medical-records.schema";

export async function createMedicalRecord(input: CreateMedicalRecordInput, doctorUserId: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: input.appointmentId },
    include: { doctor: true },
  });
  if (!appointment) throw new Error("Appointment not found");
  if (appointment.doctor.userId !== doctorUserId) throw new Error("Not your appointment");
  if (appointment.status !== "IN_CONSULTATION" && appointment.status !== "COMPLETED") {
    throw new Error("Appointment must be in consultation or completed");
  }

  const existing = await prisma.medicalRecord.findUnique({ where: { appointmentId: input.appointmentId } });
  if (existing) throw new Error("Medical record already exists for this appointment");

  const record = await prisma.medicalRecord.create({
    data: {
      appointmentId: input.appointmentId,
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      symptoms: input.symptoms ?? null,
      diagnosisNotes: input.diagnosisNotes ?? null,
      prescription: input.prescription ?? null,
      additionalNotes: input.additionalNotes ?? null,
    },
  });

  // Mark appointment completed once record is created
  await prisma.appointment.update({ where: { id: input.appointmentId }, data: { status: "COMPLETED" } });

  return record;
}

export async function getMedicalRecordByAppointment(appointmentId: string) {
  return prisma.medicalRecord.findUnique({
    where: { appointmentId },
    include: {
      patient: { select: { id: true, fullName: true, dateOfBirth: true, gender: true } },
      doctor: { include: { user: { select: { fullName: true } } } },
    },
  });
}

export async function getPatientMedicalHistory(patientId: string) {
  return prisma.medicalRecord.findMany({
    where: { patientId },
    orderBy: { createdAt: "desc" },
    include: {
      doctor: { include: { user: { select: { fullName: true } } } },
      appointment: { select: { startsAt: true, reason: true } },
    },
  });
}

export async function updateMedicalRecord(id: string, input: UpdateMedicalRecordInput, doctorUserId: string) {
  const record = await prisma.medicalRecord.findUnique({ where: { id }, include: { doctor: true } });
  if (!record) throw new Error("Record not found");
  if (record.doctor.userId !== doctorUserId) throw new Error("Not your record");

  return prisma.medicalRecord.update({
    where: { id },
    data: {
      ...(input.symptoms !== undefined && { symptoms: input.symptoms ?? null }),
      ...(input.diagnosisNotes !== undefined && { diagnosisNotes: input.diagnosisNotes ?? null }),
      ...(input.prescription !== undefined && { prescription: input.prescription ?? null }),
      ...(input.additionalNotes !== undefined && { additionalNotes: input.additionalNotes ?? null }),
    },
  });
}
