import { prisma } from "../../lib/prisma";

function localDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildDayRange(days: number): { start: Date; end: Date; keys: string[] } {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date();
  start.setDate(start.getDate() - days + 1);
  start.setHours(0, 0, 0, 0);
  const keys: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    keys.push(localDate(d));
  }
  return { start, end, keys };
}

export async function getOverview() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd   = new Date(todayStart.getTime() + 86_400_000);

  const [totalPatients, totalDoctors, apptMonth, apptToday, completed] = await Promise.all([
    prisma.patient.count(),
    prisma.doctor.count({ where: { user: { isActive: true } } }),
    prisma.appointment.count({ where: { startsAt: { gte: monthStart } } }),
    prisma.appointment.count({ where: { startsAt: { gte: todayStart, lt: todayEnd } } }),
    prisma.appointment.findMany({
      where: { status: "COMPLETED" },
      select: { startsAt: true, doctor: { select: { consultationFee: true } } },
    }),
  ]);

  const totalRevenue = completed.reduce((s, a) => s + (Number(a.doctor.consultationFee) || 0), 0);
  const monthRevenue = completed
    .filter(a => a.startsAt >= monthStart)
    .reduce((s, a) => s + (Number(a.doctor.consultationFee) || 0), 0);

  return {
    totalPatients,
    totalDoctors,
    appointmentsThisMonth: apptMonth,
    appointmentsToday: apptToday,
    totalRevenue,
    monthRevenue,
    completedTotal: completed.length,
  };
}

export async function getDailyAppointments(days = 30) {
  const { start, end, keys } = buildDayRange(days);
  const rows = await prisma.appointment.findMany({
    where: { startsAt: { gte: start, lte: end } },
    select: { startsAt: true },
  });
  const map: Record<string, number> = Object.fromEntries(keys.map(k => [k, 0]));
  for (const r of rows) {
    const k = localDate(r.startsAt);
    if (k in map) map[k] = map[k]! + 1;
  }
  return keys.map(date => ({ date, count: map[date] }));
}

export async function getDailyRevenue(days = 30) {
  const { start, end, keys } = buildDayRange(days);
  const rows = await prisma.appointment.findMany({
    where: { startsAt: { gte: start, lte: end }, status: "COMPLETED" },
    select: { startsAt: true, doctor: { select: { consultationFee: true } } },
  });
  const map: Record<string, number> = Object.fromEntries(keys.map(k => [k, 0]));
  for (const r of rows) {
    const k = localDate(r.startsAt);
    if (k in map) map[k] = map[k]! + (Number(r.doctor.consultationFee) || 0);
  }
  return keys.map(date => ({ date, revenue: map[date] }));
}

export async function getByStatus() {
  const results = await prisma.appointment.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  return results.map(r => ({ status: r.status, count: r._count._all }));
}

export async function getDoctorActivity() {
  const doctors = await prisma.doctor.findMany({
    include: {
      user: { select: { fullName: true } },
      _count: { select: { appointments: true } },
    },
    orderBy: { appointments: { _count: "desc" } },
    take: 10,
  });

  const completedCounts = await prisma.appointment.groupBy({
    by: ["doctorId"],
    where: { status: "COMPLETED" },
    _count: { _all: true },
  });
  const completedMap = new Map(completedCounts.map(c => [c.doctorId, c._count._all]));

  return doctors.map(d => ({
    name: d.user.fullName,
    total: d._count.appointments,
    completed: completedMap.get(d.id) ?? 0,
    revenue: (completedMap.get(d.id) ?? 0) * (Number(d.consultationFee) || 0),
  }));
}
