import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../../config/env";
import { HttpError } from "../../utils/http-error";

export interface MensagemEmail {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  enviar(mensagem: MensagemEmail): Promise<void>;
}

export class EmailService implements EmailSender {
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      dnsTimeout: 5_000,
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
      auth:
        env.SMTP_USER.length > 0
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined
    });
  }

  async enviar(mensagem: MensagemEmail): Promise<void> {
    if (!env.EMAIL_ENABLED) {
      throw new HttpError(503, "EMAIL_DESATIVADO", "Envio de email desativado");
    }
    await this.transporter.sendMail({
      from: env.EMAIL_FROM,
      to: mensagem.to,
      subject: mensagem.subject,
      text: mensagem.text
    });
  }
}
