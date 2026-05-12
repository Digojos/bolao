"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesController = void 0;
const zod_1 = require("zod");
const matches_service_1 = require("../services/matches.service");
const matchPhaseValues = [
    "GROUP",
    "ROUND_OF_16",
    "QUARTER_FINAL",
    "SEMI_FINAL",
    "THIRD_PLACE",
    "FINAL",
];
const createMatchSchema = zod_1.z.object({
    phase: zod_1.z.enum(matchPhaseValues),
    groupName: zod_1.z.string().optional(),
    homeTeam: zod_1.z.string().min(2),
    awayTeam: zod_1.z.string().min(2),
    kickoffAt: zod_1.z.string().datetime(),
    order: zod_1.z.number().int().nonnegative().default(0),
});
const resultSchema = zod_1.z.object({
    homeScore: zod_1.z.number().int().min(0),
    awayScore: zod_1.z.number().int().min(0),
});
const simulationPredictionSchema = zod_1.z.object({
    matchId: zod_1.z.number().int().positive(),
    homeGuess: zod_1.z.number().int().min(0),
    awayGuess: zod_1.z.number().int().min(0),
});
const simulationSchema = zod_1.z.object({
    predictions: zod_1.z.array(simulationPredictionSchema).optional(),
});
exports.matchesController = {
    async list(_req, res) {
        const matches = await matches_service_1.matchesService.list();
        return res.json({ matches });
    },
    async create(req, res) {
        const data = createMatchSchema.parse(req.body);
        const match = await matches_service_1.matchesService.create(data);
        return res.status(201).json({ match });
    },
    async updateResult(req, res) {
        const params = zod_1.z.object({ matchId: zod_1.z.coerce.number().int().positive() }).parse(req.params);
        const data = resultSchema.parse(req.body);
        const match = await matches_service_1.matchesService.updateResult({
            matchId: params.matchId,
            homeScore: data.homeScore,
            awayScore: data.awayScore,
            adminId: req.user.userId,
        });
        return res.json({ match });
    },
    async simulate(req, res) {
        const data = simulationSchema.parse(req.body ?? {});
        const simulation = await matches_service_1.matchesService.simulate(req.user.userId, data.predictions);
        if (simulation.missingMatches.length > 0) {
            return res.status(400).json({
                message: "Preencha todos os palpites da fase de grupos para visualizar a simulacao.",
                blankMatches: simulation.missingMatches.map((match) => `${match} - Palpite em branco`),
            });
        }
        return res.json(simulation);
    },
};
//# sourceMappingURL=matches.controller.js.map