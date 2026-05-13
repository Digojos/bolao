"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rankingRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.rankingRepository = {
    findUsersWithScore() {
        return prisma_1.prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                userScore: {
                    select: {
                        totalPoints: true,
                        exactHits: true,
                        outcomeHits: true,
                    },
                },
            },
        });
    },
    findLatestSettledMatchUpdate() {
        return prisma_1.prisma.match.findFirst({
            where: {
                homeScore: { not: null },
                awayScore: { not: null },
            },
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true },
        });
    },
    findUserWithScore(userId) {
        return prisma_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                userScore: {
                    select: {
                        totalPoints: true,
                        exactHits: true,
                        outcomeHits: true,
                    },
                },
            },
        });
    },
    findUserRoundScores(userId) {
        return prisma_1.prisma.userRoundScore.findMany({
            where: { userId },
            orderBy: [{ roundKey: "asc" }],
            select: {
                roundKey: true,
                points: true,
                exactHits: true,
                outcomeHits: true,
            },
        });
    },
    findSettledPredictionBreakdownByUser(userId) {
        return prisma_1.prisma.prediction.findMany({
            where: {
                userId,
                match: {
                    homeScore: { not: null },
                    awayScore: { not: null },
                },
            },
            orderBy: [{ match: { order: "asc" } }],
            select: {
                homeGuess: true,
                awayGuess: true,
                points: true,
                match: {
                    select: {
                        id: true,
                        order: true,
                        phase: true,
                        groupName: true,
                        homeTeam: true,
                        awayTeam: true,
                        homeScore: true,
                        awayScore: true,
                        kickoffAt: true,
                    },
                },
            },
        });
    },
    findMatchWithPredictions(matchId) {
        return prisma_1.prisma.match.findUnique({
            where: { id: matchId },
            select: {
                id: true,
                homeScore: true,
                awayScore: true,
                predictions: {
                    select: {
                        id: true,
                        userId: true,
                        homeGuess: true,
                        awayGuess: true,
                    },
                },
            },
        });
    },
    transaction(fn) {
        return prisma_1.prisma.$transaction(fn);
    },
    updatePredictionPoints(tx, id, points) {
        return tx.prediction.update({
            where: { id },
            data: { points },
        });
    },
    findSettledPredictionsByUser(tx, userId) {
        return tx.prediction.findMany({
            where: {
                userId,
                match: {
                    homeScore: { not: null },
                    awayScore: { not: null },
                },
            },
            select: {
                points: true,
                match: {
                    select: {
                        phase: true,
                        groupName: true,
                    },
                },
            },
        });
    },
    upsertUserScore(tx, userId, data) {
        return tx.userScore.upsert({
            where: { userId },
            update: data,
            create: {
                userId,
                ...data,
            },
        });
    },
    clearUserRoundScores(tx, userId) {
        return tx.userRoundScore.deleteMany({ where: { userId } });
    },
    createUserRoundScores(tx, rows) {
        return tx.userRoundScore.createMany({ data: rows });
    },
};
//# sourceMappingURL=ranking.repository.js.map