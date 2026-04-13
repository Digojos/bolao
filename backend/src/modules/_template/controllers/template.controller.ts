// Copie este arquivo para o novo modulo e renomeie para <modulo>.controller.ts

import type { Request, Response } from "express";
import { z } from "zod";
import { templateService } from "../services/template.service";

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
});

export const templateController = {
  async list(req: Request, res: Response) {
    listQuerySchema.parse(req.query);

    const result = await templateService.list();
    return res.json(result);
  },
};
