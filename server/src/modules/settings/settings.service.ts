import { prisma } from "../../lib/prisma";

const SETTINGS_ID = "default";

export async function getSettings() {
  return prisma.clinicSettings.upsert({
    where:  { id: SETTINGS_ID },
    create: { id: SETTINGS_ID },
    update: {},
  });
}

export async function updateSettings(input: {
  clinicName?:             string;
  phone?:                  string | null;
  email?:                  string | null;
  address?:                string | null;
  currency?:               string;
  defaultConsultationFee?: number | null;
  defaultSlotMinutes?:     number;
  workdayStart?:           string;
  workdayEnd?:             string;
}) {
  return prisma.clinicSettings.upsert({
    where:  { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, ...input },
    update: input,
  });
}
