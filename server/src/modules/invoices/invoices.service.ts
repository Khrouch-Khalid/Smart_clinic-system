import { prisma } from "../../lib/prisma";

const INVOICE_INCLUDE = {
  appointment: {
    include: {
      patient: { select: { id: true, fullName: true, phone: true, email: true } },
      doctor: {
        include: { user: { select: { fullName: true } } },
      },
    },
  },
} as const;

export async function getOrCreateInvoice(appointmentId: string) {
  const existing = await prisma.invoice.findUnique({
    where: { appointmentId },
    include: INVOICE_INCLUDE,
  });
  if (existing) return existing;

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { doctor: true },
  });
  if (!appointment) throw new Error("Appointment not found");
  if (!["IN_CONSULTATION", "COMPLETED"].includes(appointment.status)) {
    throw new Error("Can only invoice in-consultation or completed appointments");
  }

  const settings = await prisma.clinicSettings.findUnique({ where: { id: "default" } });
  const amount = appointment.doctor.consultationFee ?? settings?.defaultConsultationFee ?? 0;
  const currency = settings?.currency ?? "MAD";

  return prisma.invoice.create({
    data: { appointmentId, amount, currency },
    include: INVOICE_INCLUDE,
  });
}

export async function updateInvoiceStatus(id: string, status: "PAID" | "UNPAID" | "CANCELLED") {
  return prisma.invoice.update({
    where: { id },
    data: {
      status,
      paidAt: status === "PAID" ? new Date() : null,
    },
    include: INVOICE_INCLUDE,
  });
}

export async function getAllInvoices(filters: {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { status, dateFrom, dateTo } = filters;
  return prisma.invoice.findMany({
    where: {
      ...(status && { status: status as any }),
      ...(dateFrom && dateTo && {
        createdAt: {
          gte: new Date(`${dateFrom}T00:00:00`),
          lte: new Date(`${dateTo}T23:59:59`),
        },
      }),
    },
    orderBy: { createdAt: "desc" },
    include: INVOICE_INCLUDE,
  });
}
