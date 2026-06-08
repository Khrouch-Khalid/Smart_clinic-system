-- CreateTable
CREATE TABLE "ClinicSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "clinicName" TEXT NOT NULL DEFAULT 'Smart Clinic',
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'MAD',
    "defaultConsultationFee" DECIMAL(65,30),
    "defaultSlotMinutes" INTEGER NOT NULL DEFAULT 30,
    "workdayStart" TEXT NOT NULL DEFAULT '08:00',
    "workdayEnd" TEXT NOT NULL DEFAULT '18:00',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicSettings_pkey" PRIMARY KEY ("id")
);
