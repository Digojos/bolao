import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../../../config/env";
import { authRepository } from "../repositories/auth.repository";

function issueToken(payload: Express.UserPayload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "12h" });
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
};
