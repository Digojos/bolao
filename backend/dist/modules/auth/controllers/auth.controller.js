"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const zod_1 = require("zod");
const auth_service_1 = require("../services/auth.service");
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    confirmPassword: zod_1.z.string().min(6),
    name: zod_1.z.string().min(2),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
});
const requestPasswordResetSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
});
const resetPasswordSchema = zod_1.z.object({
    token: zod_1.z.string().min(1),
    password: zod_1.z.string().min(6),
    confirmPassword: zod_1.z.string().min(6),
});
const changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1),
    newPassword: zod_1.z.string().min(6),
    confirmPassword: zod_1.z.string().min(6),
});
const adminResetPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    newPassword: zod_1.z.string().min(6),
    confirmPassword: zod_1.z.string().min(6),
});
exports.authController = {
    async register(req, res) {
        const data = registerSchema.parse(req.body);
        const result = await auth_service_1.authService.register(data);
        return res.status(result.status).json(result.body);
    },
    async login(req, res) {
        const data = loginSchema.parse(req.body);
        const result = await auth_service_1.authService.login(data);
        return res.status(result.status).json(result.body);
    },
    async me(req, res) {
        const result = await auth_service_1.authService.me(req.user.userId);
        return res.json(result);
    },
    async requestPasswordReset(req, res) {
        const data = requestPasswordResetSchema.parse(req.body);
        const result = await auth_service_1.authService.requestPasswordReset(data);
        return res.status(result.status).json(result.body);
    },
    async resetPassword(req, res) {
        const data = resetPasswordSchema.parse(req.body);
        const result = await auth_service_1.authService.resetPassword(data);
        return res.status(result.status).json(result.body);
    },
    async changePassword(req, res) {
        const data = changePasswordSchema.parse(req.body);
        const result = await auth_service_1.authService.changePassword(req.user.userId, data);
        return res.status(result.status).json(result.body);
    },
    async adminResetPassword(req, res) {
        const data = adminResetPasswordSchema.parse(req.body);
        const result = await auth_service_1.authService.adminResetPassword(data);
        return res.status(result.status).json(result.body);
    },
};
//# sourceMappingURL=auth.controller.js.map