"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../../config/env");
const auth_repository_1 = require("../repositories/auth.repository");
function issueToken(payload) {
    return jsonwebtoken_1.default.sign(payload, env_1.env.JWT_SECRET, { expiresIn: "12h" });
}
exports.authService = {
    async register(data) {
        if (data.password !== data.confirmPassword) {
            return { status: 400, body: { message: "Senha e confirmacao precisam ser iguais." } };
        }
        const existing = await auth_repository_1.authRepository.findByEmail(data.email);
        if (existing) {
            return { status: 409, body: { message: "Email ja cadastrado." } };
        }
        const passwordHash = await bcrypt_1.default.hash(data.password, 10);
        const usersCount = await auth_repository_1.authRepository.countUsers();
        const role = usersCount === 0 ? "ADMIN" : "PLAYER";
        const user = await auth_repository_1.authRepository.createUser({
            email: data.email,
            name: data.name,
            passwordHash,
            role,
        });
        const token = issueToken({ userId: user.id, email: user.email, role: user.role });
        return {
            status: 201,
            body: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                },
            },
        };
    },
    async login(data) {
        const user = await auth_repository_1.authRepository.findByEmail(data.email);
        if (!user) {
            return { status: 401, body: { message: "Credenciais invalidas." } };
        }
        const validPassword = await bcrypt_1.default.compare(data.password, user.passwordHash);
        if (!validPassword) {
            return { status: 401, body: { message: "Credenciais invalidas." } };
        }
        const token = issueToken({ userId: user.id, email: user.email, role: user.role });
        return {
            status: 200,
            body: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                },
            },
        };
    },
    async me(userId) {
        const user = await auth_repository_1.authRepository.findPublicById(userId);
        return { user };
    },
};
//# sourceMappingURL=auth.service.js.map