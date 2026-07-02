"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../middleware/auth");
const auth_controller_1 = require("./controllers/auth.controller");
exports.authRouter = (0, express_1.Router)();
exports.authRouter.post("/register", auth_controller_1.authController.register);
exports.authRouter.post("/login", auth_controller_1.authController.login);
exports.authRouter.post("/password-reset/request", auth_controller_1.authController.requestPasswordReset);
exports.authRouter.post("/password-reset/confirm", auth_controller_1.authController.resetPassword);
exports.authRouter.put("/password", auth_1.requireAuth, auth_controller_1.authController.changePassword);
exports.authRouter.put("/admin/reset-password", auth_1.requireAuth, auth_1.requireAdmin, auth_controller_1.authController.adminResetPassword);
exports.authRouter.get("/me", auth_1.requireAuth, auth_controller_1.authController.me);
//# sourceMappingURL=auth.routes.js.map