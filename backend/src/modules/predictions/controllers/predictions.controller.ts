import type { Request, Response } from "express";
import { z } from "zod";
import { predictionsService } from "../services/predictions.service";

const predictionSchema = z.object({
  matchId: z.number().int().positive(),
  homeGuess: z.number().int().min(0),
  awayGuess: z.number().int().min(0),
});

const predictionListSchema = z.object({
  predictions: z.array(predictionSchema).min(1),
});

export const predictionsController = {
  async list(req: Request, res: Response) {
    const predictions = await predictionsService.listByUser(req.user!.userId);
    return res.json({ predictions });
  },

  async saveBulk(req: Request, res: Response) {
    const data = predictionListSchema.parse(req.body);
    const result = await predictionsService.saveBulk(req.user!.userId, data.predictions);
    return res.status(result.status).json(result.body);
  },

  async importFile(req: Request, res: Response) {
    if (!req.file) {
      return res.status(400).json({ message: "Arquivo nao enviado." });
    }

    const result = await predictionsService.importFile(req.user!.userId, req.file.buffer, req.file.originalname);
    return res.status(result.status).json(result.body);
  },

  async downloadXlsxTemplate(req: Request, res: Response) {
    const buffer = await predictionsService.buildXlsxTemplate(req.user!.userId);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=template-palpites.xlsx");
    return res.send(buffer);
  },
};
