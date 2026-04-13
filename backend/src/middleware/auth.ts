import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token ausente." });
  }

  const token = authHeader.split(" ")[1] ?? "";

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as unknown as Express.UserPayload;
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ message: "Token invalido." });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({ message: "Acesso permitido apenas para admin." });
  }

  return next();
}
