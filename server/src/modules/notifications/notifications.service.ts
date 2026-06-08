import { prisma } from "../../lib/prisma";

export async function getNotifications() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd   = new Date(todayStart.getTime() + 86_400_000);

  const [pending, checkedIn] = await Promise.all([
    prisma.appointment.findMany({
      where: { status: "PENDING" },
      include: {
        patient: { select: { fullName: true } },
        doctor:  { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.appointment.findMany({
      where: { status: "CHECKED_IN", startsAt: { gte: todayStart, lt: todayEnd } },
      include: {
        patient: { select: { fullName: true } },
        doctor:  { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
  ]);

  const items = [
    ...pending.map(a => ({
      id:          a.id,
      type:        "PENDING" as const,
      patientName: a.patient.fullName,
      doctorName:  a.doctor.user.fullName,
      startsAt:    a.startsAt,
      updatedAt:   a.updatedAt,
    })),
    ...checkedIn.map(a => ({
      id:          a.id,
      type:        "CHECKED_IN" as const,
      patientName: a.patient.fullName,
      doctorName:  a.doctor.user.fullName,
      startsAt:    a.startsAt,
      updatedAt:   a.updatedAt,
    })),
  ].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));

  return { total: items.length, items };
}
