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
};
//# sourceMappingURL=auth.controller.js.map