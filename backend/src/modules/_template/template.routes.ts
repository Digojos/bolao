// Copie este arquivo para o novo modulo e renomeie para <modulo>.routes.ts

import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { templateController } from "./controllers/template.controller";

export const templateRouter = Router();

// Routes devem apenas mapear HTTP + middlewares + controller.
templateRouter.get("/", requireAuth, templateController.list);
