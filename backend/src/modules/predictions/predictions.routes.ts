import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../../middleware/auth";
import { predictionsController } from "./controllers/predictions.controller";

const upload = multer({ storage: multer.memoryStorage() });

export const predictionsRouter = Router();

predictionsRouter.get("/", requireAuth, predictionsController.list);
predictionsRouter.post("/bulk", requireAuth, predictionsController.saveBulk);
predictionsRouter.post("/import", requireAuth, upload.single("file"), predictionsController.importFile);
predictionsRouter.get("/template/xlsx", requireAuth, predictionsController.downloadXlsxTemplate);
