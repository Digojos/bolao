"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const error_handler_1 = require("./middleware/error-handler");
const auth_routes_1 = require("./modules/auth/auth.routes");
const matches_routes_1 = require("./modules/matches/matches.routes");
const predictions_routes_1 = require("./modules/predictions/predictions.routes");
const ranking_routes_1 = require("./modules/ranking/ranking.routes");
const openapi_1 = require("./docs/openapi");
exports.app = (0, express_1.default)();
exports.app.use((0, helmet_1.default)());
exports.app.use((0, cors_1.default)());
exports.app.use(express_1.default.json());
exports.app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});
exports.app.get("/docs.json", (_req, res) => {
    res.json(openapi_1.openApiDocument);
});
exports.app.use("/docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(openapi_1.openApiDocument));
exports.app.use("/auth", auth_routes_1.authRouter);
exports.app.use("/matches", matches_routes_1.matchesRouter);
exports.app.use("/predictions", predictions_routes_1.predictionsRouter);
exports.app.use("/ranking", ranking_routes_1.rankingRouter);
exports.app.use(error_handler_1.errorHandler);
//# sourceMappingURL=app.js.map