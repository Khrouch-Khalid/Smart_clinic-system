import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import type { CreateStaffInput, ResetPasswordInput } from "./staff.schema";

export async function getAllStaff() {
  const users = await prisma.user.findMany({
    where: { role: { in: ["DOCTOR", "RECEPTIONIST"] } },
    select: {
      id:        true,
      fullName:  true,
      email:     true,
      phone:     true,
      role:      true,
      isActive:  true,
      createdAt: true,
      doctorProfile:      { select: { id: true, specialization: true, consultationFee: true, isAvailable: true } },
      receptionistProfile:{ select: { id: true } },
    },
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });
  return users;
}

export async function createStaffMember(input: CreateStaffInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new Error("Email already in use");

  const hashed = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email:    input.email,
      password: hashed,
      phone:    input.phone ?? null,
      role:     input.role,
      ...(input.role === "DOCTOR" && {
        doctorProfile: {
          create: {
            specialization:  input.specialization ?? "General",
            bio:             input.bio ?? null,
            consultationFee: input.consultationFee ?? null,
          },
        },
      }),
      ...(input.role === "RECEPTIONIST" && {
        receptionistProfile: { create: {} },
      }),
    },
    select: {
      id: true, fullName: true, email: true, phone: true, role: true,
      isActive: true, createdAt: true,
      doctorProfile:       { select: { id: true, specialization: true, consultationFee: true } },
      receptionistProfile: { select: { id: true } },
    },
  });

  return user;
}

export async function toggleStaffActive(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new Error("User not found");
  if (user.role === "ADMIN") throw new Error("Cannot deactivate admin accounts");

  return prisma.user.update({
    where: { id },
    data:  { isActive: !user.isActive },
    select: { id: true, isActive: true },
  });
}

export async function resetPassword(id: string, input: ResetPasswordInput) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new Error("User not found");

  const hashed = await bcrypt.hash(input.newPassword, 10);
  await prisma.user.update({ where: { id }, data: { password: hashed } });
  return { message: "Password updated" };
}
