"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rankingController = void 0;
const ranking_service_1 = require("../services/ranking.service");
exports.rankingController = {
    async list(_req, res) {
        const result = await ranking_service_1.rankingService.getRanking();
        return res.json(result);
    },
};
//# sourceMappingURL=ranking.controller.js.map