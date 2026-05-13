import { scoreMatchPrediction } from "../../../utils/score";
import { rankingRepository } from "../repositories/ranking.repository";

type RankingBaseRow = {
  userId: string;
  name: string;
  email: string;
  totalPoints: number;
  exactHits: number;
  outcomeHits: number;
};

type RankingRoundRow = {
  roundKey: string;
  points: number;
  exactHits: number;
  outcomeHits: number;
};

type RankingMatchBreakdownRow = {
  matchId: number;
  gameNumber: number;
  roundKey: string;
  phase: string;
  groupName: string | null;
  homeTeam: string;
  awayTeam: string;
  homeGuess: number;
  awayGuess: number;
  homeScore: number;
  awayScore: number;
  points: number;
  kickoffAt: Date;
};

type RankingUser = {
  id: string;
  name: string;
  email: string;
  userScore: {
    totalPoints: number;
    exactHits: number;
    outcomeHits: number;
  } | null;
};

type PredictionToUpdate = {
  id: string;
  userId: string;
  points: number;
};

function toRoundKey(phase: string, groupName: string | null): string {
  return groupName ? `${phase}_${groupName}` : phase;
}

export const rankingService = {
  async getRanking() {
    const users: RankingUser[] = await rankingRepository.findUsersWithScore();
    const latestSettledMatch = await rankingRepository.findLatestSettledMatchUpdate();

    const ranking = users
      .map((user: RankingUser): RankingBaseRow => ({
        userId: user.id,
        name: user.name,
        email: user.email,
        totalPoints: user.userScore?.totalPoints ?? 0,
        exactHits: user.userScore?.exactHits ?? 0,
        outcomeHits: user.userScore?.outcomeHits ?? 0,
      }))
      .sort((a: RankingBaseRow, b: RankingBaseRow) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.exactHits !== a.exactHits) return b.exactHits - a.exactHits;
        if (b.outcomeHits !== a.outcomeHits) return b.outcomeHits - a.outcomeHits;
        return a.name.localeCompare(b.name);
      })
      .map((row: RankingBaseRow, index: number) => ({
        ...row,
        rank: index + 1,
      }));

    return {
      ranking,
      lastUpdatedAt: latestSettledMatch?.updatedAt?.toISOString() ?? null,
    };
  },

  async getUserBreakdown(userId: string) {
    const user = await rankingRepository.findUserWithScore(userId);
    if (!user) {
      return null;
    }

    const rounds = await rankingRepository.findUserRoundScores(userId);
    const predictions = await rankingRepository.findSettledPredictionBreakdownByUser(userId);

    const matches: RankingMatchBreakdownRow[] = predictions.map((prediction) => ({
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
      rounds: rounds as RankingRoundRow[],
      matches,
    };
  },

  async recalculateScoresForMatch(matchId: number) {
    const matchWithPredictions = await rankingRepository.findMatchWithPredictions(matchId);

    if (!matchWithPredictions || matchWithPredictions.homeScore === null || matchWithPredictions.awayScore === null) {
      return;
    }

    const realHomeScore = matchWithPredictions.homeScore;
    const realAwayScore = matchWithPredictions.awayScore;

    const updates: PredictionToUpdate[] = matchWithPredictions.predictions.map((prediction: {
      id: string;
      userId: string;
      homeGuess: number;
      awayGuess: number;
    }) => ({
      id: prediction.id,
      userId: prediction.userId,
      points: scoreMatchPrediction(prediction.homeGuess, prediction.awayGuess, realHomeScore, realAwayScore),
    }));

    const affectedUserIds: string[] = Array.from(new Set(updates.map((item: PredictionToUpdate) => item.userId)));

    await rankingRepository.transaction(async (tx) => {
      for (const update of updates) {
        await rankingRepository.updatePredictionPoints(tx, update.id, update.points);
      }

      for (const userId of affectedUserIds) {
        const settledPredictions = await rankingRepository.findSettledPredictionsByUser(tx, userId);

        let totalPoints = 0;
        let exactHits = 0;
        let outcomeHits = 0;
        const byRound = new Map<string, { points: number; exactHits: number; outcomeHits: number }>();

        for (const prediction of settledPredictions) {
          totalPoints += prediction.points;
          if (prediction.points === 5) exactHits += 1;
          if (prediction.points === 2) outcomeHits += 1;

          const roundKey = toRoundKey(prediction.match.phase, prediction.match.groupName);
          const current = byRound.get(roundKey) ?? { points: 0, exactHits: 0, outcomeHits: 0 };
          current.points += prediction.points;
          if (prediction.points === 5) current.exactHits += 1;
          if (prediction.points === 2) current.outcomeHits += 1;
          byRound.set(roundKey, current);
        }

        await rankingRepository.upsertUserScore(tx, userId, { totalPoints, exactHits, outcomeHits });
        await rankingRepository.clearUserRoundScores(tx, userId);

        const rows = Array.from(byRound.entries()).map(([roundKey, data]) => ({
          userId,
          roundKey,
          points: data.points,
          exactHits: data.exactHits,
          outcomeHits: data.outcomeHits,
        }));

        if (rows.length > 0) {
          await rankingRepository.createUserRoundScores(tx, rows);
        }
      }
    });
  },
};
