import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { authController } from "./controllers/auth.controller";

export const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.get("/me", requireAuth, authController.me);
