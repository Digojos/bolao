"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rankingController = void 0;
const zod_1 = require("zod");
const ranking_service_1 = require("../services/ranking.service");
exports.rankingController = {
    async list(_req, res) {
        const result = await ranking_service_1.rankingService.getRanking();
        return res.json(result);
    },
    async details(req, res) {
        const params = zod_1.z.object({ userId: zod_1.z.string().min(1) }).parse(req.params);
        const result = await ranking_service_1.rankingService.getUserBreakdown(params.userId);
        if (!result) {
            return res.status(404).json({ message: "Usuario nao encontrado." });
        }
        return res.json(result);
    },
};
//# sourceMappingURL=ranking.controller.js.map