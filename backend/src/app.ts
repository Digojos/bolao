import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { errorHandler } from "./middleware/error-handler";
import { authRouter } from "./modules/auth/auth.routes";
import { matchesRouter } from "./modules/matches/matches.routes";
import { predictionsRouter } from "./modules/predictions/predictions.routes";
import { rankingRouter } from "./modules/ranking/ranking.routes";
import { openApiDocument } from "./docs/openapi";

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/docs.json", (_req, res) => {
  res.json(openApiDocument);
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.use("/auth", authRouter);
app.use("/matches", matchesRouter);
app.use("/predictions", predictionsRouter);
app.use("/ranking", rankingRouter);

app.use(errorHandler);
