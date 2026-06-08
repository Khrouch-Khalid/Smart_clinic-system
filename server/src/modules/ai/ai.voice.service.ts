import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "../../lib/prisma";

function getClient() {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "your-api-key-here") throw new Error("ANTHROPIC_API_KEY is not configured");
  return new Anthropic({ apiKey: key });
}

/* ── Tool definitions ───────────────────────────────────────── */
const TOOLS: Anthropic.Tool[] = [
  {
    name: "get_today_summary",
    description: "Get a summary of today's clinic appointments: total count, counts by status, and the next upcoming appointments.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "get_appointments",
    description: "Get appointments for a specific date, optionally filtered by doctor name and/or status.",
    input_schema: {
      type: "object",
      properties: {
        date:       { type: "string", description: "Date in YYYY-MM-DD format" },
        doctorName: { type: "string", description: "Partial doctor name to search" },
        status:     { type: "string", description: "Status: PENDING | CONFIRMED | CHECKED_IN | IN_CONSULTATION | COMPLETED | CANCELLED | NO_SHOW" },
      },
      required: ["date"],
    },
  },
  {
    name: "get_available_slots",
    description: "Get free (unbooked) time slots available for booking on a given date, optionally for a specific doctor.",
    input_schema: {
      type: "object",
      properties: {
        date:       { type: "string", description: "Date in YYYY-MM-DD format" },
        doctorName: { type: "string", description: "Partial doctor name (optional)" },
      },
      required: ["date"],
    },
  },
  {
    name: "get_doctor_list",
    description: "Get the list of all available doctors and their specializations.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
];

/* ── Tool implementations ───────────────────────────────────── */

function fmtTime(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function todaySummary() {
  const now   = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end   = new Date(now); end.setHours(23, 59, 59, 999);

  const appts = await prisma.appointment.findMany({
    where: { startsAt: { gte: start, lte: end } },
    orderBy: { startsAt: "asc" },
    include: {
      patient: { select: { fullName: true } },
      doctor:  { include: { user: { select: { fullName: true } } } },
    },
  });

  const counts: Record<string, number> = {};
  for (const a of appts) counts[a.status] = (counts[a.status] || 0) + 1;

  const upcoming = appts
    .filter((a) => ["PENDING", "CONFIRMED", "CHECKED_IN", "IN_CONSULTATION"].includes(a.status))
    .slice(0, 5)
    .map((a) => ({ time: fmtTime(a.startsAt), patient: a.patient.fullName, doctor: `Dr. ${a.doctor.user.fullName}`, status: a.status }));

  return { total: appts.length, counts, upcoming };
}

async function getAppointments(input: { date: string; doctorName?: string; status?: string }) {
  const { date, doctorName, status } = input;
  const where: any = {
    startsAt: { gte: new Date(`${date}T00:00:00`), lt: new Date(`${date}T23:59:59`) },
  };
  if (status)     where.status = status;
  if (doctorName) where.doctor = { user: { fullName: { contains: doctorName, mode: "insensitive" } } };

  const appts = await prisma.appointment.findMany({
    where, orderBy: { startsAt: "asc" },
    include: {
      patient: { select: { fullName: true } },
      doctor:  { include: { user: { select: { fullName: true } } } },
    },
  });

  if (!appts.length) return { message: `No appointments found for ${date}`, appointments: [] };

  return {
    total: appts.length,
    appointments: appts.map((a) => ({
      time:    fmtTime(a.startsAt),
      patient: a.patient.fullName,
      doctor:  `Dr. ${a.doctor.user.fullName}`,
      status:  a.status,
      reason:  a.reason ?? null,
    })),
  };
}

async function getAvailableSlots(input: { date: string; doctorName?: string }) {
  const { date, doctorName } = input;
  const dayOfWeek = new Date(`${date}T12:00:00`).getDay();

  const doctors = await prisma.doctor.findMany({
    where: {
      isAvailable: true,
      ...(doctorName && { user: { fullName: { contains: doctorName, mode: "insensitive" } } }),
    },
    include: {
      user:           { select: { fullName: true } },
      availabilities: { where: { dayOfWeek, isActive: true } },
    },
  });

  if (!doctors.length) return { message: "No doctors available on that day", results: [] };

  const results = await Promise.all(
    doctors.map(async (doc) => {
      const avail = doc.availabilities[0];
      if (!avail) return { doctor: doc.user.fullName, dayOff: true, freeSlots: [] };

      const startParts = avail.startTime.split(":").map(Number);
      const endParts   = avail.endTime.split(":").map(Number);
      const step = avail.slotMinutes || 30;
      let cur = (startParts[0] ?? 8)  * 60 + (startParts[1] ?? 0);
      const end = (endParts[0] ?? 18) * 60 + (endParts[1] ?? 0);
      const allSlots: string[] = [];
      while (cur + step <= end) {
        allSlots.push(`${String(Math.floor(cur / 60)).padStart(2, "0")}:${String(cur % 60).padStart(2, "0")}`);
        cur += step;
      }

      const booked = await prisma.appointment.findMany({
        where: {
          doctorId: doc.id,
          status:   { notIn: ["CANCELLED", "NO_SHOW"] },
          startsAt: { gte: new Date(`${date}T00:00:00`), lt: new Date(`${date}T23:59:59`) },
        },
        select: { startsAt: true },
      });

      const bookedSet = new Set(booked.map((b) => fmtTime(b.startsAt)));

      return {
        doctor:       doc.user.fullName,
        workingHours: `${avail.startTime}–${avail.endTime}`,
        freeSlots:    allSlots.filter((s) => !bookedSet.has(s)),
        bookedCount:  booked.length,
      };
    })
  );

  return { date, results };
}

async function getDoctorList() {
  const doctors = await prisma.doctor.findMany({
    where: { isAvailable: true },
    include: { user: { select: { fullName: true } } },
    orderBy: { user: { fullName: "asc" } },
  });
  return doctors.map((d) => ({
    name:           d.user.fullName,
    specialization: d.specialization,
    fee:            d.consultationFee ? Number(d.consultationFee) : null,
  }));
}

async function executeTool(name: string, input: any): Promise<any> {
  switch (name) {
    case "get_today_summary":   return todaySummary();
    case "get_appointments":    return getAppointments(input);
    case "get_available_slots": return getAvailableSlots(input);
    case "get_doctor_list":     return getDoctorList();
    default:                    throw new Error(`Unknown tool: ${name}`);
  }
}

/* ── Main export ────────────────────────────────────────────── */

export async function voiceQuery(query: string, language: "ar" | "en"): Promise<string> {
  const client   = getClient();
  const today    = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const dayName  = today.toLocaleDateString("en-US", { weekday: "long" });

  const system = [
    "You are a helpful AI voice assistant for a medical clinic.",
    `Today is ${dayName}, ${todayStr}.`,
    "Answer in 1–3 short, natural sentences. Be direct.",
    language === "ar"
      ? "Always respond in Arabic."
      : "Respond in the same language as the user's question (French or English).",
  ].join(" ");

  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: query },
  ];

  let response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 512,
    system,
    tools: TOOLS,
    messages,
  });

  // Agentic loop — max 3 rounds
  for (let round = 0; round < 3 && response.stop_reason === "tool_use"; round++) {
    const toolUses = response.content.filter(
      (c): c is Anthropic.ToolUseBlock => c.type === "tool_use"
    );

    messages.push({ role: "assistant", content: response.content });

    const toolResults: Anthropic.ToolResultBlockParam[] = await Promise.all(
      toolUses.map(async (tu) => ({
        type:        "tool_result" as const,
        tool_use_id: tu.id,
        content:     JSON.stringify(
          await executeTool(tu.name, tu.input).catch((e: any) => ({ error: e.message }))
        ),
      }))
    );

    messages.push({ role: "user", content: toolResults });

    response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      system,
      tools: TOOLS,
      messages,
    });
  }

  const text = response.content.find((c): c is Anthropic.TextBlock => c.type === "text");
  return text?.text ?? (language === "ar" ? "عذراً، لم أتمكن من معالجة طلبك." : "Sorry, I could not process your request.");
}
