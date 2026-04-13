import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../src/modules/auth/repositories/auth.repository", () => ({
  authRepository: {
    findByEmail: vi.fn(),
    countUsers: vi.fn(),
    createUser: vi.fn(),
    findPublicById: vi.fn(),
  },
}));

vi.mock("bcrypt", () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}));

vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn(),
  },
}));

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authRepository } from "../../src/modules/auth/repositories/auth.repository";
import { authService } from "../../src/modules/auth/services/auth.service";

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve retornar 400 quando senha e confirmacao forem diferentes", async () => {
    const result = await authService.register({
      email: "user@test.com",
      password: "123456",
      confirmPassword: "654321",
      name: "User",
    });

    expect(result.status).toBe(400);
    expect(result.body.message).toBe("Senha e confirmacao precisam ser iguais.");
  });

  it("deve registrar usuario com sucesso", async () => {
    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce(null);
    vi.mocked(authRepository.countUsers).mockResolvedValueOnce(0);
    vi.mocked(bcrypt.hash).mockResolvedValueOnce("hash123" as never);
    vi.mocked(authRepository.createUser).mockResolvedValueOnce({
      id: "u1",
      email: "user@test.com",
      name: "User",
      role: "ADMIN",
    } as never);
    vi.mocked(jwt.sign).mockReturnValueOnce("token123" as never);

    const result = await authService.register({
      email: "user@test.com",
      password: "123456",
      confirmPassword: "123456",
      name: "User",
    });

    expect(result.status).toBe(201);
    if (result.status !== 201 || !("user" in result.body) || !("token" in result.body)) {
      throw new Error("Resposta inesperada para registro com sucesso.");
    }

    expect(result.body.token).toBe("token123");
    expect(result.body.user.role).toBe("ADMIN");
    expect(authRepository.createUser).toHaveBeenCalled();
  });
});
