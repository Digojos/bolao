"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.authRepository = {
    findByEmail(email) {
        return prisma_1.prisma.user.findUnique({ where: { email } });
    },
    countUsers() {
        return prisma_1.prisma.user.count();
    },
    createUser(data) {
        return prisma_1.prisma.user.create({ data });
    },
    findPublicById(id) {
        return prisma_1.prisma.user.findUnique({
            where: { id },
            select: { id: true, email: true, name: true, role: true },
        });
    },
};
//# sourceMappingURL=auth.repository.js.map