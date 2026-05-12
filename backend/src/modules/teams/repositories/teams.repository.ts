import { prisma } from "../../../lib/prisma";

export const teamsRepository = {
  listFifaRankings() {
    return prisma.$queryRaw<Array<{ name: string; normalizedName: string; fifaRanking: number }>>`
      SELECT name, normalizedName, fifaRanking
      FROM Team
      ORDER BY fifaRanking ASC
    `;
  },
};