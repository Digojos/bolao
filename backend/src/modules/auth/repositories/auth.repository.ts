import { prisma } from "../../../lib/prisma";

export const authRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  countUsers() {
    return prisma.user.count();
  },

  createUser(data: { email: string; name: string; passwordHash: string; role: "ADMIN" | "PLAYER" }) {
    return prisma.user.create({ data });
  },

  findPublicById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true },
    });
  },
};
