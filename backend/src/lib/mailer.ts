import nodemailer from "nodemailer";
import { env } from "../config/env";

type PasswordResetMailInput = {
  to: string;
  userName: string;
  resetLink: string;
  expiresInMinutes: number;
};

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
}

export const mailer = {
  async sendPasswordResetMail(input: PasswordResetMailInput) {
    const smtpTransporter = getTransporter();

    if (!smtpTransporter) {
      console.log("[password-reset] SMTP nao configurado. Link de reset:", input.resetLink);
      return;
    }

    await smtpTransporter.sendMail({
      from: env.SMTP_FROM,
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
