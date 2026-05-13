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
    async updateResult(matchId, data) {
        const match = await prisma_1.prisma.match.update({
            where: { id: matchId },
            data: {
                homeScore: data.homeScore,
                awayScore: data.awayScore,
            },
        });
        const hasCardData = data.homeYellowCards !== undefined ||
            data.awayYellowCards !== undefined ||
            data.homeRedCards !== undefined ||
            data.awayRedCards !== undefined;
        if (hasCardData) {
            await prisma_1.prisma.$executeRaw `
        UPDATE \
          \`Match\`
        SET
          \`homeYellowCards\` = ${data.homeYellowCards ?? null},
          \`awayYellowCards\` = ${data.awayYellowCards ?? null},
          \`homeRedCards\` = ${data.homeRedCards ?? null},
          \`awayRedCards\` = ${data.awayRedCards ?? null}
        WHERE \`id\` = ${matchId}
      `;
        }
        return {
            ...match,
            homeYellowCards: data.homeYellowCards ?? null,
            awayYellowCards: data.awayYellowCards ?? null,
            homeRedCards: data.homeRedCards ?? null,
            awayRedCards: data.awayRedCards ?? null,
        };
    },
    createAuditLog(data) {
        return prisma_1.prisma.auditLog.create({ data });
    },
};
//# sourceMappingURL=matches.repository.js.map