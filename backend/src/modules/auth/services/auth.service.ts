import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../../../config/env";
import { mailer } from "../../../lib/mailer";
import { authRepository } from "../repositories/auth.repository";

function issueToken(payload: Express.UserPayload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "12h" });
}

function hashResetToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export const authService = {
  async register(data: { email: string; password: string; confirmPassword: string; name: string }) {
    if (data.password !== data.confirmPassword) {
      return { status: 400 as const, body: { message: "Senha e confirmacao precisam ser iguais." } };
    }

    const existing = await authRepository.findByEmail(data.email);
    if (existing) {
      return { status: 409 as const, body: { message: "Email ja cadastrado." } };
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const usersCount = await authRepository.countUsers();
    const role = usersCount === 0 ? "ADMIN" : "PLAYER";

    const user = await authRepository.createUser({
      email: data.email,
      name: data.name,
      passwordHash,
      role,
    });

    const token = issueToken({ userId: user.id, email: user.email, role: user.role });

    return {
      status: 201 as const,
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

  async login(data: { email: string; password: string }) {
    const user = await authRepository.findByEmail(data.email);
    if (!user) {
      return { status: 401 as const, body: { message: "Credenciais invalidas." } };
    }

    const validPassword = await bcrypt.compare(data.password, user.passwordHash);
    if (!validPassword) {
      return { status: 401 as const, body: { message: "Credenciais invalidas." } };
    }

    const token = issueToken({ userId: user.id, email: user.email, role: user.role });

    return {
      status: 200 as const,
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

  async me(userId: string) {
    const user = await authRepository.findPublicById(userId);
    return { user };
  },

  async requestPasswordReset(data: { email: string }) {
    const genericMessage = "Se o email existir, enviaremos instrucoes para redefinir sua senha.";
    const user = await authRepository.findByEmail(data.email);

    if (!user) {
      return {
        status: 200 as const,
        body: { message: genericMessage },
      };
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const resetPasswordToken = hashResetToken(rawToken);
    const expiresInMinutes = env.RESET_PASSWORD_TOKEN_TTL_MINUTES;
    const resetPasswordExpiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    await authRepository.setResetPasswordToken(user.id, resetPasswordToken, resetPasswordExpiresAt);

    const resetLink = `${env.FRONTEND_URL.replace(/\/$/, "")}/redefinir-senha?token=${rawToken}`;

    try {
      await mailer.sendPasswordResetMail({
        to: user.email,
        userName: user.name,
        resetLink,
        expiresInMinutes,
      });
    } catch (error) {
      console.error("Falha ao enviar email de reset de senha:", error);
    }

    return {
      status: 200 as const,
      body: { message: genericMessage },
    };
  },

  async changePassword(userId: string, data: { currentPassword: string; newPassword: string; confirmPassword: string }) {
    if (data.newPassword !== data.confirmPassword) {
      return {
        status: 400 as const,
        body: { message: "Nova senha e confirmacao precisam ser iguais." },
      };
    }

    const user = await authRepository.findPublicByIdWithHash(userId);
    if (!user) {
      return { status: 404 as const, body: { message: "Usuario nao encontrado." } };
    }

    const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
    if (!valid) {
      return { status: 400 as const, body: { message: "Senha atual incorreta." } };
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await authRepository.updatePassword(userId, passwordHash);

    return { status: 200 as const, body: { message: "Senha alterada com sucesso." } };
  },

  async resetPassword(data: { token: string; password: string; confirmPassword: string }) {
    if (data.password !== data.confirmPassword) {
      return {
        status: 400 as const,
        body: { message: "Senha e confirmacao precisam ser iguais." },
      };
    }

    const resetPasswordToken = hashResetToken(data.token);
    const user = await authRepository.findByResetPasswordToken(resetPasswordToken);
    const expiresAt = (user as { resetPasswordExpiresAt?: Date | null } | null)?.resetPasswordExpiresAt;

    if (!user || !expiresAt || expiresAt.getTime() < Date.now()) {
      return {
        status: 400 as const,
        body: { message: "Token de reset invalido ou expirado." },
      };
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    await authRepository.updatePasswordAndClearReset(user.id, passwordHash);

    return {
      status: 200 as const,
      body: { message: "Senha redefinida com sucesso." },
    };
  },

  async adminResetPassword(data: { email: string; newPassword: string; confirmPassword: string }) {
    if (data.newPassword !== data.confirmPassword) {
      return {
        status: 400 as const,
        body: { message: "Nova senha e confirmacao precisam ser iguais." },
      };
    }

    const user = await authRepository.findByEmail(data.email);
    if (!user) {
      return { status: 404 as const, body: { message: "Usuario nao encontrado." } };
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await authRepository.updatePasswordByEmail(data.email, passwordHash);

    return { status: 200 as const, body: { message: "Senha redefinida com sucesso." } };
  },
};
