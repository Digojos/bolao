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

  findLatestSettledMatchUpdate() {
    return prisma.match.findFirst({
      where: {
        homeScore: { not: null },
        awayScore: { not: null },
      },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    });
  },

  findUserWithScore(userId: string) {
    return prisma.user.findUnique({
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

  findUserRoundScores(userId: string) {
    return prisma.userRoundScore.findMany({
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

  findSettledPredictionBreakdownByUser(userId: string) {
    return prisma.prediction.findMany({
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
