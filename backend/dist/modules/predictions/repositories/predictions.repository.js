"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictionsRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.predictionsRepository = {
    listByUser(userId) {
        return prisma_1.prisma.prediction.findMany({
            where: { userId },
            orderBy: { matchId: "asc" },
        });
    },
    findMatchById(matchId) {
        return prisma_1.prisma.match.findUnique({ where: { id: matchId } });
    },
    upsertPrediction(data) {
        return prisma_1.prisma.prediction.upsert({
            where: {
                userId_matchId: {
                    userId: data.userId,
                    matchId: data.matchId,
                },
            },
            update: {
                homeGuess: data.homeGuess,
                awayGuess: data.awayGuess,
            },
            create: data,
        });
    },
    listMatchesForTemplate() {
        return prisma_1.prisma.match.findMany({
            orderBy: { id: "asc" },
            select: { id: true, homeTeam: true, awayTeam: true },
        });
    },
    listPredictionsForTemplate(userId) {
        return prisma_1.prisma.prediction.findMany({
            where: { userId },
            select: { matchId: true, homeGuess: true, awayGuess: true },
        });
    },
};
//# sourceMappingURL=predictions.repository.js.map