"use strict";
// Copie este arquivo para o novo modulo e renomeie para <modulo>.routes.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const template_controller_1 = require("./controllers/template.controller");
exports.templateRouter = (0, express_1.Router)();
// Routes devem apenas mapear HTTP + middlewares + controller.
exports.templateRouter.get("/", auth_1.requireAuth, template_controller_1.templateController.list);
//# sourceMappingURL=template.routes.js.map