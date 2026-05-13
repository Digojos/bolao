"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rankingService = void 0;
const score_1 = require("../../../utils/score");
const ranking_repository_1 = require("../repositories/ranking.repository");
function toRoundKey(phase, groupName) {
    return groupName ? `${phase}_${groupName}` : phase;
}
exports.rankingService = {
    async getRanking() {
        const users = await ranking_repository_1.rankingRepository.findUsersWithScore();
        const latestSettledMatch = await ranking_repository_1.rankingRepository.findLatestSettledMatchUpdate();
        const ranking = users
            .map((user) => ({
            userId: user.id,
            name: user.name,
            email: user.email,
            totalPoints: user.userScore?.totalPoints ?? 0,
            exactHits: user.userScore?.exactHits ?? 0,
            outcomeHits: user.userScore?.outcomeHits ?? 0,
        }))
            .sort((a, b) => {
            if (b.totalPoints !== a.totalPoints)
                return b.totalPoints - a.totalPoints;
            if (b.exactHits !== a.exactHits)
                return b.exactHits - a.exactHits;
            if (b.outcomeHits !== a.outcomeHits)
                return b.outcomeHits - a.outcomeHits;
            return a.name.localeCompare(b.name);
        })
            .map((row, index) => ({
            ...row,
            rank: index + 1,
        }));
        return {
            ranking,
            lastUpdatedAt: latestSettledMatch?.updatedAt?.toISOString() ?? null,
        };
    },
    async getUserBreakdown(userId) {
        const user = await ranking_repository_1.rankingRepository.findUserWithScore(userId);
        if (!user) {
            return null;
        }
        const rounds = await ranking_repository_1.rankingRepository.findUserRoundScores(userId);
        const predictions = await ranking_repository_1.rankingRepository.findSettledPredictionBreakdownByUser(userId);
        const matches = predictions.map((prediction) => ({
            matchId: prediction.match.id,
            gameNumber: prediction.match.order,
            roundKey: toRoundKey(prediction.match.phase, prediction.match.groupName),
            phase: prediction.match.phase,
            groupName: prediction.match.groupName,
            homeTeam: prediction.match.homeTeam,
            awayTeam: prediction.match.awayTeam,
            homeGuess: prediction.homeGuess,
            awayGuess: prediction.awayGuess,
            homeScore: prediction.match.homeScore ?? 0,
            awayScore: prediction.match.awayScore ?? 0,
            points: prediction.points,
            kickoffAt: prediction.match.kickoffAt,
        }));
        return {
            user: {
                userId: user.id,
                name: user.name,
                email: user.email,
                totalPoints: user.userScore?.totalPoints ?? 0,
                exactHits: user.userScore?.exactHits ?? 0,
                outcomeHits: user.userScore?.outcomeHits ?? 0,
            },
            rounds: rounds,
            matches,
        };
    },
    async recalculateScoresForMatch(matchId) {
        const matchWithPredictions = await ranking_repository_1.rankingRepository.findMatchWithPredictions(matchId);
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
        await ranking_repository_1.rankingRepository.transaction(async (tx) => {
            for (const update of updates) {
                await ranking_repository_1.rankingRepository.updatePredictionPoints(tx, update.id, update.points);
            }
            for (const userId of affectedUserIds) {
                const settledPredictions = await ranking_repository_1.rankingRepository.findSettledPredictionsByUser(tx, userId);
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
                    const current = byRound.get(roundKey) ?? { points: 0, exactHits: 0, outcomeHits: 0 };
                    current.points += prediction.points;
                    if (prediction.points === 5)
                        current.exactHits += 1;
                    if (prediction.points === 2)
                        current.outcomeHits += 1;
                    byRound.set(roundKey, current);
                }
                await ranking_repository_1.rankingRepository.upsertUserScore(tx, userId, { totalPoints, exactHits, outcomeHits });
                await ranking_repository_1.rankingRepository.clearUserRoundScores(tx, userId);
                const rows = Array.from(byRound.entries()).map(([roundKey, data]) => ({
                    userId,
                    roundKey,
                    points: data.points,
                    exactHits: data.exactHits,
                    outcomeHits: data.outcomeHits,
                }));
                if (rows.length > 0) {
                    await ranking_repository_1.rankingRepository.createUserRoundScores(tx, rows);
                }
            }
        });
    },
};
//# sourceMappingURL=ranking.service.js.map