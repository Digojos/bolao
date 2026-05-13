import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { rankingController } from "./controllers/ranking.controller";

export const rankingRouter = Router();

rankingRouter.get("/", requireAuth, rankingController.list);
rankingRouter.get("/:userId/details", requireAuth, rankingController.details);
