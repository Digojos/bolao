import { Router } from "express";
import { requireAdmin, requireAuth } from "../../middleware/auth";
import { matchesController } from "./controllers/matches.controller";

export const matchesRouter = Router();

matchesRouter.get("/", requireAuth, matchesController.list);
matchesRouter.post("/simulation", requireAuth, matchesController.simulate);
matchesRouter.post("/", requireAuth, requireAdmin, matchesController.create);
matchesRouter.put("/:matchId/result", requireAuth, requireAdmin, matchesController.updateResult);
