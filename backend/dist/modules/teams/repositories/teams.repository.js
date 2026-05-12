"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.teamsRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.teamsRepository = {
    listFifaRankings() {
        return prisma_1.prisma.$queryRaw `
      SELECT name, normalizedName, fifaRanking
      FROM Team
      ORDER BY fifaRanking ASC
    `;
    },
};
//# sourceMappingURL=teams.repository.js.map