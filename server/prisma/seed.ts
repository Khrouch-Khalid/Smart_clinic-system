import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const hash = (p: string) => bcrypt.hash(p, 10);

function slot(daysOffset: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}
function add30(d: Date): Date {
  return new Date(d.getTime() + 30 * 60_000);
}

async function main() {

  /* ── 1. USERS ─────────────────────────────────────────── */

  await prisma.user.upsert({
    where: { email: "admin@clinic.com" },
    update: { fullName: "Admin User" },
    create: {
      fullName: "Admin User",
      email: "admin@clinic.com",
      password: await hash("admin123"),
      role: "ADMIN",
    },
  });

  // Receptionist
  const recUser = await prisma.user.upsert({
    where: { email: "receptionist@clinic.com" },
    update: { fullName: "نادية الشاوي" },
    create: {
      fullName: "نادية الشاوي",
      email: "receptionist@clinic.com",
      password: await hash("recep123"),
      role: "RECEPTIONIST",
    },
  });
  await prisma.receptionist.upsert({
    where: { userId: recUser.id },
    update: {},
    create: { userId: recUser.id, shiftStart: "08:00", shiftEnd: "17:00" },
  });

  // Doctor 1 — يوسف بنعلي
  const d1User = await prisma.user.upsert({
    where: { email: "doctor@clinic.com" },
    update: { fullName: "د. يوسف بنعلي" },
    create: {
      fullName: "د. يوسف بنعلي",
      email: "doctor@clinic.com",
      password: await hash("doctor123"),
      role: "DOCTOR",
      phone: "+212 661 234 567",
    },
  });
  let doc1 = await prisma.doctor.findUnique({ where: { userId: d1User.id } });
  if (!doc1) {
    doc1 = await prisma.doctor.create({
      data: {
        userId: d1User.id,
        specialization: "طب عام",
        bio: "خبرة 10 سنوات في الطب العام وتشخيص الأمراض الداخلية.",
        consultationFee: 150,
        isAvailable: true,
        availabilities: {
          create: [
            { dayOfWeek: 1, startTime: "09:00", endTime: "17:00", slotMinutes: 30 },
            { dayOfWeek: 2, startTime: "09:00", endTime: "17:00", slotMinutes: 30 },
            { dayOfWeek: 3, startTime: "09:00", endTime: "17:00", slotMinutes: 30 },
            { dayOfWeek: 4, startTime: "09:00", endTime: "17:00", slotMinutes: 30 },
            { dayOfWeek: 5, startTime: "09:00", endTime: "17:00", slotMinutes: 30 },
          ],
        },
      },
    });
  }

  // Doctor 2 — فاطمة الزهراء الإدريسي
  const d2User = await prisma.user.upsert({
    where: { email: "doctor2@clinic.com" },
    update: { fullName: "د. فاطمة الزهراء الإدريسي" },
    create: {
      fullName: "د. فاطمة الزهراء الإدريسي",
      email: "doctor2@clinic.com",
      password: await hash("doctor123"),
      role: "DOCTOR",
      phone: "+212 662 345 678",
    },
  });
  let doc2 = await prisma.doctor.findUnique({ where: { userId: d2User.id } });
  if (!doc2) {
    doc2 = await prisma.doctor.create({
      data: {
        userId: d2User.id,
        specialization: "طب الأطفال",
        bio: "متخصصة في طب الأطفال وتغذية الرضع مع خبرة 8 سنوات.",
        consultationFee: 200,
        isAvailable: true,
        availabilities: {
          create: [
            { dayOfWeek: 1, startTime: "08:00", endTime: "16:00", slotMinutes: 30 },
            { dayOfWeek: 2, startTime: "08:00", endTime: "16:00", slotMinutes: 30 },
            { dayOfWeek: 3, startTime: "08:00", endTime: "16:00", slotMinutes: 30 },
            { dayOfWeek: 4, startTime: "08:00", endTime: "16:00", slotMinutes: 30 },
            { dayOfWeek: 6, startTime: "09:00", endTime: "13:00", slotMinutes: 30 },
          ],
        },
      },
    });
  }

  /* ── 2. CLINIC SETTINGS ───────────────────────────────── */

  await prisma.clinicSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      clinicName: "عيادة الصحة الذكية",
      phone: "+212 522 100 200",
      email: "contact@smartclinic.ma",
      address: "123 شارع محمد الخامس، الدار البيضاء",
      currency: "MAD",
      defaultConsultationFee: 150,
      defaultSlotMinutes: 30,
      workdayStart: "08:00",
      workdayEnd: "18:00",
    },
  });

  /* ── 3. PATIENTS ──────────────────────────────────────── */

  // Skip if patients already seeded
  const existingCount = await prisma.patient.count();
  if (existingCount >= 15) {
    console.log("ℹ️  Patients already seeded — skipping patients & appointments.");
    console.log("✅ Seed complete (settings + users refreshed).");
    return;
  }

  const patientsData = [
    { fullName: "أحمد بنعلي",          phone: "+212 661 001 001", gender: "MALE",   dob: "1985-03-12", address: "الدار البيضاء، درب السلطان" },
    { fullName: "فاطمة أمراني",         phone: "+212 661 002 002", gender: "FEMALE", dob: "1992-07-24", address: "الرباط، أكدال" },
    { fullName: "محمد التازي",          phone: "+212 661 003 003", gender: "MALE",   dob: "1978-11-05", address: "فاس، البوجلود" },
    { fullName: "سارة بوسعيد",          phone: "+212 661 004 004", gender: "FEMALE", dob: "1995-01-18", address: "مراكش، جليز" },
    { fullName: "عمر إدريسي",           phone: "+212 661 005 005", gender: "MALE",   dob: "1970-09-30", address: "الدار البيضاء، عين السبع" },
    { fullName: "مليكة الحاجي",         phone: "+212 661 006 006", gender: "FEMALE", dob: "1988-04-14", address: "سلا، بوعرقوب" },
    { fullName: "يوسف الحداد",          phone: "+212 661 007 007", gender: "MALE",   dob: "2000-06-22", address: "طنجة، المدينة" },
    { fullName: "نادية الطاهري",        phone: "+212 661 008 008", gender: "FEMALE", dob: "1983-12-03", address: "أكادير، تالبرجت" },
    { fullName: "رشيد الزرهوني",        phone: "+212 661 009 009", gender: "MALE",   dob: "1965-08-17", address: "مكناس، حمرية" },
    { fullName: "زينب القطاني",         phone: "+212 661 010 010", gender: "FEMALE", dob: "1998-02-28", address: "الدار البيضاء، المعاريف" },
    { fullName: "كريم المنصوري",        phone: "+212 661 011 011", gender: "MALE",   dob: "1975-05-09", address: "القنيطرة، سيدي الطيبي" },
    { fullName: "ليلى الفاسي",          phone: "+212 661 012 012", gender: "FEMALE", dob: "1991-10-20", address: "وجدة، المحطة" },
    { fullName: "حسن بن موسى",          phone: "+212 661 013 013", gender: "MALE",   dob: "1958-07-07", address: "الجديدة، سيدي بوزيد" },
    { fullName: "هدى بنيس",             phone: "+212 661 014 014", gender: "FEMALE", dob: "2003-11-15", address: "الدار البيضاء، بوشنتوف" },
    { fullName: "طارق الشرقاوي",        phone: "+212 661 015 015", gender: "MALE",   dob: "1980-03-25", address: "سطات، القيادة" },
  ];

  const patients = await Promise.all(
    patientsData.map(p =>
      prisma.patient.create({
        data: {
          fullName: p.fullName,
          phone:    p.phone,
          gender:   p.gender as any,
          dateOfBirth: new Date(p.dob),
          address:  p.address,
        },
      })
    )
  );

  /* ── 4. APPOINTMENTS ──────────────────────────────────── */

  // Helper: create appointment + optional medical record
  async function appt(
    patientIdx: number,
    docId: string,
    daysOffset: number,
    hour: number,
    minute: number,
    status: string,
    reason: string,
    record?: { symptoms: string; diagnosis: string; prescription: string }
  ) {
    const startsAt = slot(daysOffset, hour, minute);
    const endsAt   = add30(startsAt);
    const a = await prisma.appointment.create({
      data: {
        patientId:  patients[patientIdx]!.id,
        doctorId:   docId,
        startsAt,
        endsAt,
        reason,
        status: status as any,
      },
    });
    if (record && status === "COMPLETED") {
      await prisma.medicalRecord.create({
        data: {
          appointmentId:  a.id,
          patientId:      patients[patientIdx]!.id,
          doctorId:       docId,
          symptoms:       record.symptoms,
          diagnosisNotes: record.diagnosis,
          prescription:   record.prescription,
        },
      });
    }
    return a;
  }

  const d1 = doc1.id;
  const d2 = doc2.id;

  // ── PAST: -30 days ──────────────────────────────────────
  await appt(0, d1, -30, 9,  0,  "COMPLETED", "صداع متكرر",
    { symptoms: "صداع شديد، دوخة، غثيان", diagnosis: "صداع توتري", prescription: "إيبوبروفين 400 ملغ، 3 مرات يومياً" });
  await appt(1, d2, -30, 9, 30, "COMPLETED", "حمى عند الطفل",
    { symptoms: "حرارة 39°، سعال جاف", diagnosis: "التهاب مجرى هوائي علوي", prescription: "باراسيتامول، شراب للسعال" });
  await appt(2, d1, -28, 10, 0, "COMPLETED", "آلام في البطن",
    { symptoms: "آلام بطنية، إسهال", diagnosis: "التهاب معوي", prescription: "سمكتا، بروبيوتيك" });
  await appt(3, d2, -27, 9,  0, "COMPLETED", "فحص دوري",
    { symptoms: "لا أعراض — فحص وقائي", diagnosis: "وضع صحي جيد", prescription: "فيتامين D، مكمل حديد" });
  await appt(4, d1, -25, 11, 0, "COMPLETED", "ضغط الدم",
    { symptoms: "صداع، تعب، ارتفاع الضغط", diagnosis: "ارتفاع ضغط الدم الأولي", prescription: "أملوديبين 5 ملغ صباحاً" });
  await appt(5, d1, -24, 14, 0, "CANCELLED", "آلام الظهر", undefined);
  await appt(6, d2, -22, 9, 30, "COMPLETED", "تطعيم",
    { symptoms: "تطعيم روتيني للطفل", diagnosis: "طفل سليم", prescription: "تطعيم MMR، باراسيتامول عند الحاجة" });
  await appt(7, d1, -21, 10, 30, "NO_SHOW", "متابعة الضغط", undefined);
  await appt(8, d1, -19, 9,  0, "COMPLETED", "التهاب الحلق",
    { symptoms: "احمرار الحلق، ألم عند البلع، حرارة 38°", diagnosis: "التهاب اللوزتين الجرثومي", prescription: "أموكسيسيلين 500 ملغ" });
  await appt(9, d2, -18, 10, 0, "COMPLETED", "مغص الرضيع",
    { symptoms: "بكاء مستمر بعد الرضاعة، انتفاخ البطن", diagnosis: "مغص رضيع", prescription: "قطرات سيميتيكون" });
  await appt(10, d1, -16, 9, 30, "COMPLETED", "سكر الدم",
    { symptoms: "عطش شديد، كثرة التبول، تعب", diagnosis: "مرحلة ما قبل السكري", prescription: "نظام غذائي، تمارين، متابعة شهرية" });
  await appt(11, d1, -15, 14, 30, "CANCELLED", "استشارة عامة", undefined);
  await appt(12, d2, -14, 9,  0, "COMPLETED", "ألم الأذن",
    { symptoms: "ألم في الأذن اليمنى، حمى خفيفة", diagnosis: "التهاب الأذن الوسطى", prescription: "قطرات أذن مضادة حيوية" });
  await appt(13, d1, -12, 10, 0, "COMPLETED", "رهاب اجتماعي",
    { symptoms: "قلق، توتر، صعوبة في النوم", diagnosis: "قلق معتدل", prescription: "إحالة للطب النفسي، تقنيات الاسترخاء" });
  await appt(0, d2, -11, 9, 30, "COMPLETED", "متابعة نمو الطفل",
    { symptoms: "فحص نمو اعتيادي — 18 شهراً", diagnosis: "نمو طبيعي للمرحلة العمرية", prescription: "فيتامين D، تغذية متوازنة" });

  // ── PAST: last 10 days ──────────────────────────────────
  await appt(4,  d1, -9,  9,  0, "COMPLETED", "متابعة ضغط الدم",
    { symptoms: "الضغط مستقر، لا شكاوى", diagnosis: "ضغط الدم مضبوط", prescription: "الاستمرار في الدواء" });
  await appt(14, d1, -8,  10, 30, "COMPLETED", "آلام المفاصل",
    { symptoms: "آلام في الركبتين، صعوبة في المشي", diagnosis: "التهاب مفاصل خفيف", prescription: "ديكلوفيناك، كمادات دافئة" });
  await appt(1,  d2, -7,  9,  0, "NO_SHOW", "متابعة", undefined);
  await appt(6,  d2, -6,  10, 0, "COMPLETED", "إسهال الرضيع",
    { symptoms: "براز مائي، جفاف خفيف", diagnosis: "إسهال حاد", prescription: "ORS، الاستمرار في الرضاعة" });
  await appt(2,  d1, -5,  9, 30, "COMPLETED", "فحص مخبري",
    { symptoms: "تعب عام، شحوب", diagnosis: "أنيميا نقص الحديد", prescription: "مكمل حديد فموي لمدة 3 أشهر" });
  await appt(5,  d1, -4,  14, 0, "COMPLETED", "آلام الظهر",
    { symptoms: "آلام أسفل الظهر، صعوبة الانحناء", diagnosis: "إجهاد عضلي", prescription: "مرخي العضلات، تمارين إطالة" });
  await appt(9,  d2, -3,  9,  0, "CANCELLED", "متابعة", undefined);
  await appt(11, d1, -2,  10, 0, "COMPLETED", "دوخة ودوار",
    { symptoms: "دوخة عند الوقوف فجأة، ضغط منخفض", diagnosis: "انخفاض ضغط الدم الوضعي", prescription: "زيادة السوائل والملح" });
  await appt(3,  d2, -2,  11, 0, "COMPLETED", "تطعيم السنوي",
    { symptoms: "تطعيم سنوي، لا شكاوى", diagnosis: "وضع صحي جيد", prescription: "تطعيم الإنفلونزا" });
  await appt(7,  d1, -1,  9, 30, "COMPLETED", "التهاب الجيوب الأنفية",
    { symptoms: "احتقان الأنف، ضغط في الوجه، رشح", diagnosis: "التهاب جيوب أنفية حاد", prescription: "بخاخ أنفي، مضاد حيوي" });

  // ── TODAY ───────────────────────────────────────────────
  await appt(10, d1, 0, 9,  0, "CONFIRMED",       "مراجعة سكر الدم",  undefined);
  await appt(12, d2, 0, 9, 30, "CHECKED_IN",      "فحص الأذن",        undefined);
  await appt(13, d1, 0, 10, 0, "IN_CONSULTATION", "متابعة نفسية",     undefined);
  await appt(14, d2, 0, 10, 30, "PENDING",         "ألم في البطن",     undefined);
  await appt(8,  d1, 0, 11, 0, "PENDING",          "التهاب الحلق مجدداً", undefined);
  await appt(0,  d2, 0, 11, 30, "CONFIRMED",       "فحص دوري للطفل",  undefined);

  // ── FUTURE: next 7 days ─────────────────────────────────
  await appt(1,  d1, 1, 9,  0, "PENDING",    "استشارة عامة",       undefined);
  await appt(2,  d2, 1, 10, 0, "PENDING",    "حمى الطفل",          undefined);
  await appt(4,  d1, 2, 9, 30, "CONFIRMED",  "متابعة ضغط الدم",    undefined);
  await appt(6,  d2, 2, 10, 30, "PENDING",   "فحص نمو",            undefined);
  await appt(5,  d1, 3, 10, 0, "PENDING",    "آلام الظهر",          undefined);
  await appt(9,  d2, 3, 9,  0, "CONFIRMED",  "فحص الرضيع الشهري",  undefined);
  await appt(11, d1, 4, 11, 0, "PENDING",    "دوخة",               undefined);
  await appt(3,  d2, 5, 9, 30, "PENDING",    "استشارة تغذية",      undefined);
  await appt(7,  d1, 7, 10, 0, "PENDING",    "متابعة الأنف",        undefined);

  console.log("\n✅  Seed complete");
  console.log("──────────────────────────────────────────────");
  console.log("   Admin         → admin@clinic.com         / admin123");
  console.log("   Receptionist  → receptionist@clinic.com  / recep123");
  console.log("   Doctor 1      → doctor@clinic.com        / doctor123  (د. يوسف بنعلي)");
  console.log("   Doctor 2      → doctor2@clinic.com       / doctor123  (د. فاطمة الزهراء)");
  console.log("──────────────────────────────────────────────");
  console.log(`   Patients      : ${patients.length}`);
  console.log(`   Appointments  : 35  (past: 20 COMPLETED, 4 CANCELLED, 2 NO_SHOW | today: 6 | future: 9)`);
  console.log(`   Medical recs  : 20`);
  console.log("──────────────────────────────────────────────");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
