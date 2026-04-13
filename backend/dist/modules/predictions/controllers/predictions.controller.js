"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictionsController = void 0;
const zod_1 = require("zod");
const predictions_service_1 = require("../services/predictions.service");
const predictionSchema = zod_1.z.object({
    matchId: zod_1.z.number().int().positive(),
    homeGuess: zod_1.z.number().int().min(0),
    awayGuess: zod_1.z.number().int().min(0),
});
const predictionListSchema = zod_1.z.object({
    predictions: zod_1.z.array(predictionSchema).min(1),
});
exports.predictionsController = {
    async list(req, res) {
        const predictions = await predictions_service_1.predictionsService.listByUser(req.user.userId);
        return res.json({ predictions });
    },
    async saveBulk(req, res) {
        const data = predictionListSchema.parse(req.body);
        const result = await predictions_service_1.predictionsService.saveBulk(req.user.userId, data.predictions);
        return res.json(result);
    },
    async importFile(req, res) {
        if (!req.file) {
            return res.status(400).json({ message: "Arquivo nao enviado." });
        }
        const result = await predictions_service_1.predictionsService.importFile(req.user.userId, req.file.buffer, req.file.originalname);
        return res.status(result.status).json(result.body);
    },
    async downloadCsvTemplate(_req, res) {
        const csv = await predictions_service_1.predictionsService.buildCsvTemplate();
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=template-palpites.csv");
        return res.send(csv);
    },
    async downloadXlsxTemplate(_req, res) {
        const buffer = await predictions_service_1.predictionsService.buildXlsxTemplate();
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", "attachment; filename=template-palpites.xlsx");
        return res.send(buffer);
    },
};
//# sourceMappingURL=predictions.controller.js.map