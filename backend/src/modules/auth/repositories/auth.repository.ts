import { prisma } from "../../../lib/prisma";

export const authRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findByResetPasswordToken(resetPasswordToken: string) {
    return prisma.user.findUnique({ where: { resetPasswordToken } });
  },

  countUsers() {
    return prisma.user.count();
  },

  createUser(data: { email: string; name: string; passwordHash: string; role: "ADMIN" | "PLAYER" }) {
    return prisma.user.create({ data });
  },

  setResetPasswordToken(userId: string, resetPasswordToken: string, resetPasswordExpiresAt: Date) {
    return prisma.user.update({
      where: { id: userId },
      data: { resetPasswordToken, resetPasswordExpiresAt },
    });
  },

  updatePasswordAndClearReset(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
      },
    });
  },

  findPublicById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true },
    });
  },

  findPublicByIdWithHash(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, passwordHash: true },
    });
  },

  updatePassword(userId: string, passwordHash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  },

  updatePasswordByEmail(email: string, passwordHash: string) {
    return prisma.user.update({
      where: { email },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
      },
    });
  },
};
