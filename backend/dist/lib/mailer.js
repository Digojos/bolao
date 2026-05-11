"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mailer = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
let transporter = null;
function getTransporter() {
    if (!env_1.env.SMTP_HOST || !env_1.env.SMTP_USER || !env_1.env.SMTP_PASS) {
        return null;
    }
    if (!transporter) {
        transporter = nodemailer_1.default.createTransport({
            host: env_1.env.SMTP_HOST,
            port: env_1.env.SMTP_PORT,
            secure: env_1.env.SMTP_PORT === 465,
            auth: {
                user: env_1.env.SMTP_USER,
                pass: env_1.env.SMTP_PASS,
            },
        });
    }
    return transporter;
}
exports.mailer = {
    async sendPasswordResetMail(input) {
        const smtpTransporter = getTransporter();
        if (!smtpTransporter) {
            console.log("[password-reset] SMTP nao configurado. Link de reset:", input.resetLink);
            return;
        }
        await smtpTransporter.sendMail({
            from: env_1.env.SMTP_FROM,
            to: input.to,
            subject: "Reset de senha - Bolao da Copa",
            text: [
                `Ola, ${input.userName}.`,
                "",
                "Recebemos uma solicitacao para redefinir sua senha.",
                `Use o link abaixo em ate ${input.expiresInMinutes} minutos:`,
                input.resetLink,
                "",
                "Se voce nao solicitou, ignore este email.",
            ].join("\n"),
            html: `
        <p>Ola, ${input.userName}.</p>
        <p>Recebemos uma solicitacao para redefinir sua senha.</p>
        <p>Use o link abaixo em ate ${input.expiresInMinutes} minutos:</p>
        <p><a href="${input.resetLink}">Redefinir senha</a></p>
        <p>Se voce nao solicitou, ignore este email.</p>
      `,
        });
    },
};
//# sourceMappingURL=mailer.js.map