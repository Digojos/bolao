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

    const match = await matchesService.updateResult({
      matchId: params.matchId,
      homeScore: data.homeScore,
      awayScore: data.awayScore,
      adminId: req.user!.userId,
    });

    return res.json({ match });
  },
};
