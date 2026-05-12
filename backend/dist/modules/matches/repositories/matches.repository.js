"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.matchesRepository = {
    findById(matchId) {
        return prisma_1.prisma.match.findUnique({ where: { id: matchId } });
    },
    list() {
        return prisma_1.prisma.match.findMany({
            orderBy: [{ phase: "asc" }, { groupName: "asc" }, { order: "asc" }, { kickoffAt: "asc" }],
        });
    },
    listGroupMatches() {
        return prisma_1.prisma.match.findMany({
            where: { phase: "GROUP" },
            orderBy: [{ groupName: "asc" }, { order: "asc" }, { kickoffAt: "asc" }],
        });
    },
    create(data) {
        return prisma_1.prisma.match.create({
            data: {
                phase: data.phase,
                groupName: data.groupName ?? null,
                homeTeam: data.homeTeam,
                awayTeam: data.awayTeam,
                kickoffAt: new Date(data.kickoffAt),
                order: data.order,
            },
        });
    },
    updateResult(matchId, data) {
        return prisma_1.prisma.match.update({
            where: { id: matchId },
            data,
        });
    },
    createAuditLog(data) {
        return prisma_1.prisma.auditLog.create({ data });
    },
};
//# sourceMappingURL=matches.repository.js.map