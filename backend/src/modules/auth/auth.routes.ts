import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { authController } from "./controllers/auth.controller";

export const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.post("/password-reset/request", authController.requestPasswordReset);
authRouter.post("/password-reset/confirm", authController.resetPassword);
authRouter.put("/password", requireAuth, authController.changePassword);
authRouter.get("/me", requireAuth, authController.me);
