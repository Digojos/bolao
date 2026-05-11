import { prisma } from "../../../lib/prisma";

export const predictionsRepository = {
  listByUser(userId: string) {
    return prisma.prediction.findMany({
      where: { userId },
      orderBy: { matchId: "asc" },
    });
  },

  findMatchById(matchId: number) {
    return prisma.match.findUnique({ where: { id: matchId } });
  },

  upsertPrediction(data: { userId: string; matchId: number; homeGuess: number; awayGuess: number }) {
    return prisma.prediction.upsert({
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
    return prisma.match.findMany({
      orderBy: { id: "asc" },
      select: { id: true, homeTeam: true, awayTeam: true },
    });
  },

  listPredictionsForTemplate(userId: string) {
    return prisma.prediction.findMany({
      where: { userId },
      select: { matchId: true, homeGuess: true, awayGuess: true },
    });
  },
};
