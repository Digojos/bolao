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

  updateResult(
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
    return prisma.match.update({
      where: { id: matchId },
      data,
    });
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
