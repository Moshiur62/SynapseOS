import nodemailer from "nodemailer";
import { env } from "../config/env";
import { HttpError } from "./http-error";

export async function sendSecurityEmail(to: string, subject: string, text: string) {
  if (!env.SMTP_URL) {
    throw new HttpError(503, "Email delivery is not configured. Set SMTP_URL before using this flow.");
  }

  try {
    const transporter = nodemailer.createTransport(env.SMTP_URL);
    await transporter.sendMail({ from: env.SMTP_FROM, to, subject, text });
  } catch {
    throw new HttpError(502, "Could not deliver email. Please try again later.");
  }
}
