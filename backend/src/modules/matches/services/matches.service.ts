import { matchesRepository } from "../repositories/matches.repository";
import { rankingService } from "../../ranking/services/ranking.service";

export const matchesService = {
  list() {
    return matchesRepository.list();
  },

  create(data: {
    phase: "GROUP" | "ROUND_OF_16" | "QUARTER_FINAL" | "SEMI_FINAL" | "THIRD_PLACE" | "FINAL";
    groupName?: string | undefined;
    homeTeam: string;
    awayTeam: string;
    kickoffAt: string;
    order: number;
  }) {
    return matchesRepository.create(data);
  },

  async updateResult(input: {
    matchId: number;
    homeScore: number;
    awayScore: number;
    adminId: string;
  }) {
    const match = await matchesRepository.updateResult(input.matchId, {
      homeScore: input.homeScore,
      awayScore: input.awayScore,
    });

    await matchesRepository.createAuditLog({
      adminId: input.adminId,
      action: "UPDATE_RESULT",
      entity: "MATCH",
      entityId: String(match.id),
      payload: JSON.stringify({ homeScore: input.homeScore, awayScore: input.awayScore }),
    });

    await rankingService.recalculateScoresForMatch(match.id);
    return match;
  },
};
