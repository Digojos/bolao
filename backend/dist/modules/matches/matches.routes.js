"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const matches_controller_1 = require("./controllers/matches.controller");
exports.matchesRouter = (0, express_1.Router)();
exports.matchesRouter.get("/", auth_1.requireAuth, matches_controller_1.matchesController.list);
exports.matchesRouter.get("/official-simulation", auth_1.requireAuth, matches_controller_1.matchesController.simulateOfficial);
exports.matchesRouter.post("/simulation", auth_1.requireAuth, matches_controller_1.matchesController.simulate);
exports.matchesRouter.post("/", auth_1.requireAuth, auth_1.requireAdmin, matches_controller_1.matchesController.create);
exports.matchesRouter.put("/:matchId/result", auth_1.requireAuth, auth_1.requireAdmin, matches_controller_1.matchesController.updateResult);
//# sourceMappingURL=matches.routes.js.map