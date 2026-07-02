"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../../config/env");
const mailer_1 = require("../../../lib/mailer");
const auth_repository_1 = require("../repositories/auth.repository");
function issueToken(payload) {
    return jsonwebtoken_1.default.sign(payload, env_1.env.JWT_SECRET, { expiresIn: "12h" });
}
function hashResetToken(token) {
    return crypto_1.default.createHash("sha256").update(token).digest("hex");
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
    async requestPasswordReset(data) {
        const genericMessage = "Se o email existir, enviaremos instrucoes para redefinir sua senha.";
        const user = await auth_repository_1.authRepository.findByEmail(data.email);
        if (!user) {
            return {
                status: 200,
                body: { message: genericMessage },
            };
        }
        const rawToken = crypto_1.default.randomBytes(32).toString("hex");
        const resetPasswordToken = hashResetToken(rawToken);
        const expiresInMinutes = env_1.env.RESET_PASSWORD_TOKEN_TTL_MINUTES;
        const resetPasswordExpiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);
        await auth_repository_1.authRepository.setResetPasswordToken(user.id, resetPasswordToken, resetPasswordExpiresAt);
        const resetLink = `${env_1.env.FRONTEND_URL.replace(/\/$/, "")}/redefinir-senha?token=${rawToken}`;
        try {
            await mailer_1.mailer.sendPasswordResetMail({
                to: user.email,
                userName: user.name,
                resetLink,
                expiresInMinutes,
            });
        }
        catch (error) {
            console.error("Falha ao enviar email de reset de senha:", error);
        }
        return {
            status: 200,
            body: { message: genericMessage },
        };
    },
    async changePassword(userId, data) {
        if (data.newPassword !== data.confirmPassword) {
            return {
                status: 400,
                body: { message: "Nova senha e confirmacao precisam ser iguais." },
            };
        }
        const user = await auth_repository_1.authRepository.findPublicByIdWithHash(userId);
        if (!user) {
            return { status: 404, body: { message: "Usuario nao encontrado." } };
        }
        const valid = await bcrypt_1.default.compare(data.currentPassword, user.passwordHash);
        if (!valid) {
            return { status: 400, body: { message: "Senha atual incorreta." } };
        }
        const passwordHash = await bcrypt_1.default.hash(data.newPassword, 10);
        await auth_repository_1.authRepository.updatePassword(userId, passwordHash);
        return { status: 200, body: { message: "Senha alterada com sucesso." } };
    },
    async resetPassword(data) {
        if (data.password !== data.confirmPassword) {
            return {
                status: 400,
                body: { message: "Senha e confirmacao precisam ser iguais." },
            };
        }
        const resetPasswordToken = hashResetToken(data.token);
        const user = await auth_repository_1.authRepository.findByResetPasswordToken(resetPasswordToken);
        const expiresAt = user?.resetPasswordExpiresAt;
        if (!user || !expiresAt || expiresAt.getTime() < Date.now()) {
            return {
                status: 400,
                body: { message: "Token de reset invalido ou expirado." },
            };
        }
        const passwordHash = await bcrypt_1.default.hash(data.password, 10);
        await auth_repository_1.authRepository.updatePasswordAndClearReset(user.id, passwordHash);
        return {
            status: 200,
            body: { message: "Senha redefinida com sucesso." },
        };
    },
    async adminResetPassword(data) {
        if (data.newPassword !== data.confirmPassword) {
            return {
                status: 400,
                body: { message: "Nova senha e confirmacao precisam ser iguais." },
            };
        }
        const user = await auth_repository_1.authRepository.findByEmail(data.email);
        if (!user) {
            return { status: 404, body: { message: "Usuario nao encontrado." } };
        }
        const passwordHash = await bcrypt_1.default.hash(data.newPassword, 10);
        await auth_repository_1.authRepository.updatePasswordByEmail(data.email, passwordHash);
        return { status: 200, body: { message: "Senha redefinida com sucesso." } };
    },
};
//# sourceMappingURL=auth.service.js.map