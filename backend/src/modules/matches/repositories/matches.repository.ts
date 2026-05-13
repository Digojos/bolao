import { prisma } from "../../../lib/prisma";

export const matchesRepository = {
  findById(matchId: number) {
    return prisma.match.findUnique({ where: { id: matchId } });
  },

  list() {
    return prisma.match.findMany({
      orderBy: [{ phase: "asc" }, { groupName: "asc" }, { order: "asc" }, { kickoffAt: "asc" }],
    });
  },

  listGroupMatches() {
    return prisma.match.findMany({
      where: { phase: "GROUP" },
      orderBy: [{ groupName: "asc" }, { order: "asc" }, { kickoffAt: "asc" }],
    });
  },

  create(data: {
    phase: "GROUP" | "ROUND_OF_16" | "QUARTER_FINAL" | "SEMI_FINAL" | "THIRD_PLACE" | "FINAL";
    groupName?: string | undefined;
    homeTeam: string;
    awayTeam: string;
    kickoffAt: string;
    order: number;
  }) {
    return prisma.match.create({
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

  async updateResult(
    matchId: number,
    data: {
      homeScore: number;
      awayScore: number;
      homeYellowCards?: number | null;
      awayYellowCards?: number | null;
      homeRedCards?: number | null;
      awayRedCards?: number | null;
    },
  ) {
    const match = await prisma.match.update({
      where: { id: matchId },
      data: {
        homeScore: data.homeScore,
        awayScore: data.awayScore,
      },
    });

    const hasCardData =
      data.homeYellowCards !== undefined ||
      data.awayYellowCards !== undefined ||
      data.homeRedCards !== undefined ||
      data.awayRedCards !== undefined;

    if (hasCardData) {
      await prisma.$executeRaw`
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

  createAuditLog(data: {
    adminId: string;
    action: string;
    entity: string;
    entityId: string;
    payload?: string;
  }) {
    return prisma.auditLog.create({ data });
  },
};
