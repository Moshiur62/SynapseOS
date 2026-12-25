import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env";
import { acceptInvitation } from "../admin/admin.service";
import { getCurrentUser, login, requestPasswordReset, resetPassword, revokeRefreshToken, rotateRefreshToken } from "./auth.service";
import { acceptInvitationSchema, forgotPasswordSchema, loginSchema, resetPasswordSchema } from "./auth.validation";

const cookieName = "synapse_refresh";
const cookieOptions = (rememberMe: boolean) => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/v1/auth",
  maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000,
});

function requestMetadata(req: Request) {
  return {
    ipAddress: req.ip,
    userAgent: req.get("user-agent") ?? undefined,
  };
}

function readCookie(req: Request, name: string): string | undefined {
  const cookie = req.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!cookie) return undefined;
  try {
    return decodeURIComponent(cookie.slice(name.length + 1));
  } catch {
    return undefined;
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await login(loginSchema.parse(req.body), requestMetadata(req));
    if (!result) return res.status(401).json({ message: "Invalid email or password" });
    res.cookie(cookieName, result.refreshToken, cookieOptions(result.rememberMe));
    const { refreshToken: _refreshToken, rememberMe: _rememberMe, ...response } = result;
    return res.json(response);
  } catch (error) {
    return next(error);
  }
}

export async function refreshController(req: Request, res: Response, next: NextFunction) {
  try {
    const token = readCookie(req, cookieName);
    const result = token ? await rotateRefreshToken(token, requestMetadata(req)) : null;
    if (!result) {
      res.clearCookie(cookieName, { ...cookieOptions(false), maxAge: undefined });
      return res.status(401).json({ message: "Refresh token is invalid or expired" });
    }
    res.cookie(cookieName, result.refreshToken, cookieOptions(result.rememberMe));
    const { refreshToken: _refreshToken, rememberMe: _rememberMe, ...response } = result;
    return res.json(response);
  } catch (error) {
    return next(error);
  }
}

export async function logoutController(req: Request, res: Response, next: NextFunction) {
  try {
    await revokeRefreshToken(readCookie(req, cookieName));
    res.clearCookie(cookieName, { ...cookieOptions(false), maxAge: undefined });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function forgotPasswordController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = forgotPasswordSchema.parse(req.body);
    await requestPasswordReset(input.email);
    return res.status(202).json({ message: "If the account exists, password reset instructions will be sent." });
  } catch (error) {
    return next(error);
  }
}

export async function resetPasswordController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = resetPasswordSchema.parse(req.body);
    await resetPassword(input.token, input.password);
    res.clearCookie(cookieName, { ...cookieOptions(false), maxAge: undefined });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function acceptInvitationController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = acceptInvitationSchema.parse(req.body);
    return res.status(201).json(await acceptInvitation(input));
  } catch (error) {
    return next(error);
  }
}

export async function meController(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await getCurrentUser(req.user!.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) {
    return next(error);
  }
}
