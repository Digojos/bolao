import type { Request, Response } from "express";
import { z } from "zod";
import { authService } from "../services/auth.service";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
  name: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const requestPasswordResetSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
  confirmPassword: z.string().min(6),
});

const adminResetPasswordSchema = z.object({
  email: z.string().email(),
  newPassword: z.string().min(6),
  confirmPassword: z.string().min(6),
});

export const authController = {
  async register(req: Request, res: Response) {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);
    return res.status(result.status).json(result.body);
  },

  async login(req: Request, res: Response) {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);
    return res.status(result.status).json(result.body);
  },

  async me(req: Request, res: Response) {
    const result = await authService.me(req.user!.userId);
    return res.json(result);
  },

  async requestPasswordReset(req: Request, res: Response) {
    const data = requestPasswordResetSchema.parse(req.body);
    const result = await authService.requestPasswordReset(data);
    return res.status(result.status).json(result.body);
  },

  async resetPassword(req: Request, res: Response) {
    const data = resetPasswordSchema.parse(req.body);
    const result = await authService.resetPassword(data);
    return res.status(result.status).json(result.body);
  },

  async changePassword(req: Request, res: Response) {
    const data = changePasswordSchema.parse(req.body);
    const result = await authService.changePassword(req.user!.userId, data);
    return res.status(result.status).json(result.body);
  },

  async adminResetPassword(req: Request, res: Response) {
    const data = adminResetPasswordSchema.parse(req.body);
    const result = await authService.adminResetPassword(data);
    return res.status(result.status).json(result.body);
  },
};
