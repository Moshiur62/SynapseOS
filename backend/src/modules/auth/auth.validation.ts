import { z } from "zod";
export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().default(false),
}).strict();

export const forgotPasswordSchema = z.object({ email: z.string().trim().email().max(254) }).strict();
export const resetPasswordSchema = z.object({
  token: z.string().min(40).max(128),
  password: z.string().min(12).max(128),
}).strict();
export const acceptInvitationSchema = z.object({
  token: z.string().min(40).max(128),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(12).max(128),
}).strict();
