import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma";

export const rankingRepository = {
  findUsersWithScore() {
    return prisma.user.findMany({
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

  findMatchWithPredictions(matchId: number) {
    return prisma.match.findUnique({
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

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  updatePredictionPoints(tx: Prisma.TransactionClient, id: string, points: number) {
    return tx.prediction.update({
      where: { id },
      data: { points },
    });
  },

  findSettledPredictionsByUser(tx: Prisma.TransactionClient, userId: string) {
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

  upsertUserScore(
    tx: Prisma.TransactionClient,
    userId: string,
    data: { totalPoints: number; exactHits: number; outcomeHits: number },
  ) {
    return tx.userScore.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        ...data,
      },
    });
  },

  clearUserRoundScores(tx: Prisma.TransactionClient, userId: string) {
    return tx.userRoundScore.deleteMany({ where: { userId } });
  },

  createUserRoundScores(
    tx: Prisma.TransactionClient,
    rows: Array<{
      userId: string;
      roundKey: string;
      points: number;
      exactHits: number;
      outcomeHits: number;
    }>,
  ) {
    return tx.userRoundScore.createMany({ data: rows });
  },
};
