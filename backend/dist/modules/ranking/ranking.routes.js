"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rankingRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const ranking_controller_1 = require("./controllers/ranking.controller");
exports.rankingRouter = (0, express_1.Router)();
exports.rankingRouter.get("/", auth_1.requireAuth, ranking_controller_1.rankingController.list);
exports.rankingRouter.get("/:userId/details", auth_1.requireAuth, ranking_controller_1.rankingController.details);
//# sourceMappingURL=ranking.routes.js.map