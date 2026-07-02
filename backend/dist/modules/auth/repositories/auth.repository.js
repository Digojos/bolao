"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.authRepository = {
    findByEmail(email) {
        return prisma_1.prisma.user.findUnique({ where: { email } });
    },
    findByResetPasswordToken(resetPasswordToken) {
        return prisma_1.prisma.user.findUnique({ where: { resetPasswordToken } });
    },
    countUsers() {
        return prisma_1.prisma.user.count();
    },
    createUser(data) {
        return prisma_1.prisma.user.create({ data });
    },
    setResetPasswordToken(userId, resetPasswordToken, resetPasswordExpiresAt) {
        return prisma_1.prisma.user.update({
            where: { id: userId },
            data: { resetPasswordToken, resetPasswordExpiresAt },
        });
    },
    updatePasswordAndClearReset(userId, passwordHash) {
        return prisma_1.prisma.user.update({
            where: { id: userId },
            data: {
                passwordHash,
                resetPasswordToken: null,
                resetPasswordExpiresAt: null,
            },
        });
    },
    findPublicById(id) {
        return prisma_1.prisma.user.findUnique({
            where: { id },
            select: { id: true, email: true, name: true, role: true },
        });
    },
    findPublicByIdWithHash(id) {
        return prisma_1.prisma.user.findUnique({
            where: { id },
            select: { id: true, email: true, name: true, role: true, passwordHash: true },
        });
    },
    updatePassword(userId, passwordHash) {
        return prisma_1.prisma.user.update({
            where: { id: userId },
            data: { passwordHash },
        });
    },
    updatePasswordByEmail(email, passwordHash) {
        return prisma_1.prisma.user.update({
            where: { email },
            data: {
                passwordHash,
                resetPasswordToken: null,
                resetPasswordExpiresAt: null,
            },
        });
    },
};
//# sourceMappingURL=auth.repository.js.map