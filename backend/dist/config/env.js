"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
require("dotenv/config");
const zod_1 = require("zod");
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]).default("development"),
    PORT: zod_1.z.coerce.number().default(3333),
    DATABASE_URL: zod_1.z.string().min(1),
    JWT_SECRET: zod_1.z.string().min(12),
    FRONTEND_URL: zod_1.z.string().url().default("http://localhost:5173"),
    RESET_PASSWORD_TOKEN_TTL_MINUTES: zod_1.z.coerce.number().int().positive().default(30),
    SMTP_HOST: zod_1.z.string().optional(),
    SMTP_PORT: zod_1.z.coerce.number().int().positive().default(587),
    SMTP_USER: zod_1.z.string().optional(),
    SMTP_PASS: zod_1.z.string().optional(),
    SMTP_FROM: zod_1.z.string().email().default("no-reply@world-cup-pool.local"),
});
exports.env = envSchema.parse(process.env);
//# sourceMappingURL=env.js.map