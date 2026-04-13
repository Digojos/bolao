"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesService = void 0;
const matches_repository_1 = require("../repositories/matches.repository");
const ranking_service_1 = require("../../ranking/services/ranking.service");
exports.matchesService = {
    list() {
        return matches_repository_1.matchesRepository.list();
    },
    create(data) {
        return matches_repository_1.matchesRepository.create(data);
    },
    async updateResult(input) {
        const match = await matches_repository_1.matchesRepository.updateResult(input.matchId, {
            homeScore: input.homeScore,
            awayScore: input.awayScore,
        });
        await matches_repository_1.matchesRepository.createAuditLog({
            adminId: input.adminId,
            action: "UPDATE_RESULT",
            entity: "MATCH",
            entityId: String(match.id),
            payload: JSON.stringify({ homeScore: input.homeScore, awayScore: input.awayScore }),
        });
        await ranking_service_1.rankingService.recalculateScoresForMatch(match.id);
        return match;
    },
};
//# sourceMappingURL=matches.service.js.map