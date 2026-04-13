import type { Request, Response } from "express";
import { rankingService } from "../services/ranking.service";

export const rankingController = {
  async list(_req: Request, res: Response) {
    const result = await rankingService.getRanking();
    return res.json(result);
  },
};
