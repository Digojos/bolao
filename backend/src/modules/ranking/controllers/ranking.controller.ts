import type { Request, Response } from "express";
import { z } from "zod";
import { rankingService } from "../services/ranking.service";

export const rankingController = {
  async list(_req: Request, res: Response) {
    const result = await rankingService.getRanking();
    return res.json(result);
  },

  async details(req: Request, res: Response) {
    const params = z.object({ userId: z.string().min(1) }).parse(req.params);
    const result = await rankingService.getUserBreakdown(params.userId);

    if (!result) {
      return res.status(404).json({ message: "Usuario nao encontrado." });
    }

    return res.json(result);
  },
};
