import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { HttpError } from "../../shared/http-error";
import { sendSecurityEmail } from "../../shared/email";
import type { LoginInput } from "./auth.types";

const shortSessionLifetimeMs = 12 * 60 * 60 * 1000;
const rememberedSessionLifetimeMs = 30 * 24 * 60 * 60 * 1000;
const passwordResetLifetimeMs = 30 * 60 * 1000;
const dummyPasswordHash = bcrypt.hash("synapseos-invalid-account-password", 12);

type RequestMetadata = { ipAddress?: string; userAgent?: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function createAccessToken(userId: string, sessionId: string): string {
  return jwt.sign({ id: userId, sid: sessionId }, env.JWT_SECRET, { expiresIn: "15m", algorithm: "HS256" });
}

function createOpaqueToken() {
  const token = randomBytes(48).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

function sessionExpiry(rememberMe: boolean, now = new Date()) {
  return new Date(now.getTime() + (rememberMe ? rememberedSessionLifetimeMs : shortSessionLifetimeMs));
}

function boundedMetadata(metadata: RequestMetadata) {
  return {
    ipAddress: metadata.ipAddress?.slice(0, 64) ?? null,
    userAgent: metadata.userAgent?.slice(0, 512) ?? null,
  };
}

function publicUser(user: {
  id: string;
  name: string;
  email: string;
  roles: { role: { name: string; permissions: { permission: { key: string } }[] } }[];
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roles: user.roles.map(({ role }) => role.name),
    permissions: [...new Set(user.roles.flatMap(({ role }) =>
      role.permissions.map(({ permission }) => permission.key),
    ))],
  };
}

const userWithAuthorization = {
  id: true,
  name: true,
  email: true,
  status: true,
  roles: {
    select: {
      role: {
        select: {
          name: true,
          permissions: { select: { permission: { select: { key: true } } } },
        },
      },
    },
  },
} as const;

export async function login(input: LoginInput, metadata: RequestMetadata = {}) {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { ...userWithAuthorization, passwordHash: true },
  });
  const passwordHash = user?.passwordHash ?? await dummyPasswordHash;
  const passwordMatches = await bcrypt.compare(input.password, passwordHash);
  const valid = Boolean(user && user.status === "ACTIVE" && passwordMatches);
  const now = new Date();
  const token = valid ? createOpaqueToken() : null;
  const rememberMe = input.rememberMe === true;

  const session = await prisma.$transaction(async (tx) => {
    await tx.loginEvent.create({
      data: {
        userId: user?.id ?? null,
        email,
        success: valid,
        ...boundedMetadata(metadata),
      },
    });
    if (!valid || !user || !token) return null;
    return tx.session.create({
      data: {
        userId: user.id,
        tokenHash: token.tokenHash,
        expiresAt: sessionExpiry(rememberMe, now),
        lastUsedAt: now,
        rememberMe,
        ...boundedMetadata(metadata),
      },
    });
  });
  if (!valid || !user || !session || !token) return null;

  return {
    token: createAccessToken(user.id, session.id),
    refreshToken: token.token,
    rememberMe,
    user: publicUser(user),
  };
}

export async function rotateRefreshToken(rawToken: string, metadata: RequestMetadata = {}) {
  const tokenHash = hashToken(rawToken);
  const existing = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: { select: userWithAuthorization } },
  });
  const now = new Date();
  if (!existing || existing.revokedAt || existing.expiresAt <= now || existing.user.status !== "ACTIVE") {
    return null;
  }

  const next = createOpaqueToken();
  const expiresAt = sessionExpiry(existing.rememberMe, now);
  const rotated = await prisma.session.updateMany({
    where: { id: existing.id, tokenHash, revokedAt: null, expiresAt: { gt: now } },
    data: {
      tokenHash: next.tokenHash,
      expiresAt,
      lastUsedAt: now,
      ...boundedMetadata(metadata),
    },
  });
  if (rotated.count !== 1) return null;

  return {
    token: createAccessToken(existing.user.id, existing.id),
    refreshToken: next.token,
    rememberMe: existing.rememberMe,
    user: publicUser(existing.user),
  };
}

export async function revokeRefreshToken(rawToken: string | undefined) {
  if (!rawToken) return;
  await prisma.session.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllSessions(userId: string, exceptSessionId?: string) {
  await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  });
}

export async function getCurrentUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { ...userWithAuthorization },
  });
  if (!user) return null;
  const { status, ...safeUser } = user;
  return { ...publicUser(safeUser), status };
}

export async function requestPasswordReset(emailInput: string, requestedById?: string) {
  if (!env.SMTP_URL) {
    throw new HttpError(503, "Email delivery is not configured. Set SMTP_URL before using password reset.");
  }
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") return;

  const token = createOpaqueToken();
  const expiresAt = new Date(Date.now() + passwordResetLifetimeMs);
  const reset = await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    const row = await tx.passwordResetToken.create({
      data: { userId: user.id, tokenHash: token.tokenHash, expiresAt },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: requestedById ?? user.id,
        action: requestedById ? "ADMIN_PASSWORD_RESET_REQUESTED" : "PASSWORD_RESET_REQUESTED",
        entityType: "User",
        entityId: user.id,
      },
    });
    return row;
  });
  const resetUrl = new URL("/reset-password", env.PUBLIC_APP_URL);
  resetUrl.hash = token.token;
  try {
    await sendSecurityEmail(
      user.email,
      "Reset your SynapseOS password",
      `Hello ${user.name},\n\nUse this secure link to choose a new password. It expires in 30 minutes and can only be used once:\n\n${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
    );
  } catch (error) {
    await prisma.passwordResetToken.delete({ where: { id: reset.id } });
    throw error;
  }
}

export async function resetPassword(token: string, password: string) {
  const now = new Date();
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, expiresAt: true, usedAt: true, user: { select: { status: true } } },
  });
  if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= now || resetToken.user.status !== "ACTIVE") {
    throw new HttpError(400, "Password reset link is invalid or expired");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const consumed = await tx.passwordResetToken.updateMany({
      where: { id: resetToken.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) throw new HttpError(400, "Password reset link is invalid or expired");
    await tx.user.update({ where: { id: resetToken.userId }, data: { passwordHash } });
    await tx.session.updateMany({
      where: { userId: resetToken.userId, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.passwordResetToken.updateMany({
      where: { userId: resetToken.userId, id: { not: resetToken.id }, usedAt: null },
      data: { usedAt: now },
    });
    await tx.auditLog.create({
      data: { action: "PASSWORD_RESET_COMPLETED", entityType: "User", entityId: resetToken.userId },
    });
  });
}
