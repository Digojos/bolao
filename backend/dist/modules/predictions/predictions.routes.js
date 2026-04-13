"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictionsRouter = void 0;
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const auth_1 = require("../../middleware/auth");
const predictions_controller_1 = require("./controllers/predictions.controller");
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
exports.predictionsRouter = (0, express_1.Router)();
exports.predictionsRouter.get("/", auth_1.requireAuth, predictions_controller_1.predictionsController.list);
exports.predictionsRouter.post("/bulk", auth_1.requireAuth, predictions_controller_1.predictionsController.saveBulk);
exports.predictionsRouter.post("/import", auth_1.requireAuth, upload.single("file"), predictions_controller_1.predictionsController.importFile);
exports.predictionsRouter.get("/template/csv", auth_1.requireAuth, predictions_controller_1.predictionsController.downloadCsvTemplate);
exports.predictionsRouter.get("/template/xlsx", auth_1.requireAuth, predictions_controller_1.predictionsController.downloadXlsxTemplate);
//# sourceMappingURL=predictions.routes.js.map