import type { Request, Response } from "express";
import { z } from "zod";
import { matchesService } from "../services/matches.service";

const matchPhaseValues = [
  "GROUP",
  "ROUND_OF_16",
  "QUARTER_FINAL",
  "SEMI_FINAL",
  "THIRD_PLACE",
  "FINAL",
] as const;

const createMatchSchema = z.object({
  phase: z.enum(matchPhaseValues),
  groupName: z.string().optional(),
  homeTeam: z.string().min(2),
  awayTeam: z.string().min(2),
  kickoffAt: z.string().datetime(),
  order: z.number().int().nonnegative().default(0),
});

const resultSchema = z.object({
  homeScore: z.number().int().min(0),
  awayScore: z.number().int().min(0),
  homeYellowCards: z.number().int().min(0).nullable().optional(),
  awayYellowCards: z.number().int().min(0).nullable().optional(),
  homeRedCards: z.number().int().min(0).nullable().optional(),
  awayRedCards: z.number().int().min(0).nullable().optional(),
});

const simulationPredictionSchema = z.object({
  matchId: z.number().int().positive(),
  homeGuess: z.number().int().min(0),
  awayGuess: z.number().int().min(0),
  winnerPick: z.enum(["HOME", "AWAY"]).optional(),
});

const simulationSchema = z.object({
  predictions: z.array(simulationPredictionSchema).optional(),
});

export const matchesController = {
  async list(_req: Request, res: Response) {
    const matches = await matchesService.list();
    return res.json({ matches });
  },

  async create(req: Request, res: Response) {
    const data = createMatchSchema.parse(req.body);
    const match = await matchesService.create(data);
    return res.status(201).json({ match });
  },

  async updateResult(req: Request, res: Response) {
    const params = z.object({ matchId: z.coerce.number().int().positive() }).parse(req.params);
    const data = resultSchema.parse(req.body);

    const permission = await matchesService.canUpdateResult(params.matchId);
    if (!permission.allowed) {
      return res.status(400).json({ message: permission.message });
    }

    const match = await matchesService.updateResult({
      matchId: params.matchId,
      homeScore: data.homeScore,
      awayScore: data.awayScore,
      homeYellowCards: data.homeYellowCards,
      awayYellowCards: data.awayYellowCards,
      homeRedCards: data.homeRedCards,
      awayRedCards: data.awayRedCards,
      adminId: req.user!.userId,
    });

    return res.json({ match });
  },

  async simulate(req: Request, res: Response) {
    const data = simulationSchema.parse(req.body ?? {});
    const simulation = await matchesService.simulate(req.user!.userId, data.predictions);

    if (simulation.missingMatches.length > 0) {
      return res.status(400).json({
        message: "Preencha todos os palpites da fase de grupos para visualizar a simulacao.",
        blankMatches: simulation.missingMatches.map((match) => `${match} - Palpite em branco`),
      });
    }

    return res.json(simulation);
  },

  async simulateOfficial(_req: Request, res: Response) {
    const simulation = await matchesService.simulateOfficial();
    return res.json(simulation);
  },
};
