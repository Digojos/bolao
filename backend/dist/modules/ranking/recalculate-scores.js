"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recalculateScoresForMatch = recalculateScoresForMatch;
const prisma_1 = require("../../lib/prisma");
const score_1 = require("../../utils/score");
function toRoundKey(phase, groupName) {
    return groupName ? `${phase}_${groupName}` : phase;
}
async function recalculateScoresForMatch(matchId) {
    const matchWithPredictions = await prisma_1.prisma.match.findUnique({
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
    if (!matchWithPredictions || matchWithPredictions.homeScore === null || matchWithPredictions.awayScore === null) {
        return;
    }
    const realHomeScore = matchWithPredictions.homeScore;
    const realAwayScore = matchWithPredictions.awayScore;
    const updates = matchWithPredictions.predictions.map((prediction) => ({
        id: prediction.id,
        userId: prediction.userId,
        points: (0, score_1.scoreMatchPrediction)(prediction.homeGuess, prediction.awayGuess, realHomeScore, realAwayScore),
    }));
    const affectedUserIds = Array.from(new Set(updates.map((item) => item.userId)));
    await prisma_1.prisma.$transaction(async (tx) => {
        for (const update of updates) {
            await tx.prediction.update({
                where: { id: update.id },
                data: { points: update.points },
            });
        }
        for (const userId of affectedUserIds) {
            const settledPredictions = await tx.prediction.findMany({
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
            let totalPoints = 0;
            let exactHits = 0;
            let outcomeHits = 0;
            const byRound = new Map();
            for (const prediction of settledPredictions) {
                totalPoints += prediction.points;
                if (prediction.points === 5)
                    exactHits += 1;
                if (prediction.points === 2)
                    outcomeHits += 1;
                const roundKey = toRoundKey(prediction.match.phase, prediction.match.groupName);
                const currentRound = byRound.get(roundKey) ?? { points: 0, exactHits: 0, outcomeHits: 0 };
                currentRound.points += prediction.points;
                if (prediction.points === 5)
                    currentRound.exactHits += 1;
                if (prediction.points === 2)
                    currentRound.outcomeHits += 1;
                byRound.set(roundKey, currentRound);
            }
            await tx.userScore.upsert({
                where: { userId },
                update: {
                    totalPoints,
                    exactHits,
                    outcomeHits,
                },
                create: {
                    userId,
                    totalPoints,
                    exactHits,
                    outcomeHits,
                },
            });
            await tx.userRoundScore.deleteMany({ where: { userId } });
            const rounds = Array.from(byRound.entries()).map(([roundKey, data]) => ({
                userId,
                roundKey,
                points: data.points,
                exactHits: data.exactHits,
                outcomeHits: data.outcomeHits,
            }));
            if (rounds.length > 0) {
                await tx.userRoundScore.createMany({ data: rounds });
            }
        }
    });
}
//# sourceMappingURL=recalculate-scores.js.map