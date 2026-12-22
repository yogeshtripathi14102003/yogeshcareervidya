// SMTP email adapter. Gmail by default (EMAIL_USER + EMAIL_PASS app password);
// set SMTP_HOST/SMTP_PORT to use any other provider (Zoho, SES SMTP, etc).
import nodemailer from "nodemailer";
import { env } from "../../../../config/env.js";

let transporter = null;

const getTransporter = () => {
  if (!env.EMAIL_USER || !env.EMAIL_PASS) throw new Error("Email is not configured: set EMAIL_USER and EMAIL_PASS");
  if (transporter) return transporter;

  transporter = env.SMTP_HOST
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT || 587,
        secure: (env.SMTP_PORT || 587) === 465,
        auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASS },
        pool: true,
      })
    : nodemailer.createTransport({
        service: "gmail",
        auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASS },
        pool: true,
      });
  return transporter;
};

export const smtpProvider = {
  name: "smtp",
  isConfigured: () => Boolean(env.EMAIL_USER && env.EMAIL_PASS),

  async sendEmail({ to, subject, html, text, attachments = [], replyTo }) {
    const info = await getTransporter().sendMail({
      from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_USER}>`,
      to,
      subject,
      html,
      text,
      attachments,
      replyTo,
    });
    return { id: info.messageId };
  },
};

export default smtpProvider;
