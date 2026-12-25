import { createHash, randomBytes } from "node:crypto";
import { Prisma, type UserStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { requestPasswordReset } from "../auth/auth.service";
import { sendSecurityEmail } from "../../shared/email";
import { HttpError } from "../../shared/http-error";

type Actor = { id: string; email?: string; sessionId?: string; roles: string[]; permissions: string[] };
type UserListFilters = {
  q?: string;
  status?: UserStatus;
  departmentId?: string;
  roleId?: string;
  page: number;
  pageSize: number;
};
const isAdministrator = (actor: Actor) => actor.roles.some((role) => ["SUPER_ADMIN", "CEO", "ADMIN"].includes(role));
const isSuperAdmin = (actor: Actor) => actor.roles.includes("SUPER_ADMIN");

function assertCanGrantRole(actor: Actor, roleName: string) {
  if (roleName === "SUPER_ADMIN" && !isSuperAdmin(actor)) {
    throw new HttpError(403, "Only a Super Admin can grant the Super Admin role");
  }
  if (roleName === "CEO" && !isSuperAdmin(actor)) {
    throw new HttpError(403, "Only a Super Admin can grant the CEO role");
  }
}

function assertAdministrator(actor: Actor) {
  if (!isAdministrator(actor)) throw new HttpError(403, "Administrator permission is required");
}

function assertUserManager(actor: Actor) {
  if (!actor.permissions.includes("users:manage")) throw new HttpError(403, "User management permission is required");
}

async function lockSuperAdminMembership(tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(831642917)`;
}

export async function listDepartments(actor: Actor) {
  if (!actor.permissions.includes("departments:read") && !actor.permissions.includes("users:manage")) {
    throw new HttpError(403, "Department access is not allowed");
  }
  return prisma.department.findMany({
    include: { company: true, _count: { select: { users: true, employees: true } } },
    orderBy: { name: "asc" },
  });
}

export async function createDepartment(input: { name: string; companyId?: string | null }, actor: Actor) {
  if (!actor.permissions.includes("departments:write")) {
    throw new HttpError(403, "Department management permission is required");
  }
  return prisma.$transaction(async (tx) => {
    const department = await tx.department.create({ data: input });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "DEPARTMENT_CREATED", entityType: "Department", entityId: department.id },
    });
    return department;
  });
}

export async function updateDepartment(
  id: string,
  input: { name: string; companyId?: string | null },
  actor: Actor,
) {
  if (!actor.permissions.includes("departments:write")) {
    throw new HttpError(403, "Department management permission is required");
  }
  return prisma.$transaction(async (tx) => {
    const department = await tx.department.update({ where: { id }, data: input });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "DEPARTMENT_UPDATED", entityType: "Department", entityId: id },
    });
    return department;
  });
}

export async function listCompanies(actor: Actor) {
  assertAdministrator(actor);
  return prisma.company.findMany({ include: { _count: { select: { departments: true } } }, orderBy: { name: "asc" } });
}

export async function createCompany(input: { name: string; currency: string }, actor: Actor) {
  assertAdministrator(actor);
  return prisma.$transaction(async (tx) => {
    const company = await tx.company.create({ data: input });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "COMPANY_CREATED", entityType: "Company", entityId: company.id },
    });
    return company;
  });
}

export async function updateCompany(id: string, input: { name?: string; currency?: string }, actor: Actor) {
  assertAdministrator(actor);
  return prisma.$transaction(async (tx) => {
    const company = await tx.company.update({ where: { id }, data: input });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "COMPANY_UPDATED", entityType: "Company", entityId: id },
    });
    return company;
  });
}

export async function listUsers(filters: UserListFilters, actor: Actor) {
  assertUserManager(actor);
  const where: Prisma.UserWhereInput = {
    ...(filters.q ? {
      OR: [
        { name: { contains: filters.q, mode: "insensitive" } },
        { email: { contains: filters.q, mode: "insensitive" } },
      ],
    } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
    ...(filters.roleId ? { roles: { some: { roleId: filters.roleId } } } : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        department: { select: { id: true, name: true } },
        roles: { select: { role: { select: { id: true, name: true } } } },
        createdAt: true,
        _count: { select: { sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.user.count({ where }),
  ]);
  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export async function inviteUser(
  input: { email: string; roleId: string; departmentId?: string | null },
  actor: Actor,
) {
  assertUserManager(actor);
  if (!env.SMTP_URL) {
    throw new HttpError(503, "Email delivery is not configured. Set SMTP_URL before inviting users.");
  }
  const email = input.email.trim().toLowerCase();
  const [existingUser, role] = await Promise.all([
    prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } }),
    prisma.role.findUnique({ where: { id: input.roleId }, select: { id: true, name: true } }),
  ]);
  if (existingUser) throw new HttpError(409, "A user with this email already exists");
  if (!role) throw new HttpError(400, "Selected role does not exist");
  assertCanGrantRole(actor, role.name);
  if (input.departmentId && !(await prisma.department.findUnique({ where: { id: input.departmentId }, select: { id: true } }))) {
    throw new HttpError(400, "Selected department does not exist");
  }

  const rawToken = randomBytes(48).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invitation = await prisma.$transaction(async (tx) => {
    await tx.invitation.updateMany({
      where: { email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const row = await tx.invitation.create({
      data: {
        email,
        tokenHash,
        invitedById: actor.id,
        roleId: role.id,
        departmentId: input.departmentId ?? null,
        expiresAt,
      },
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_INVITED",
        entityType: "Invitation",
        entityId: row.id,
        metadata: { email, roleName: role.name, departmentId: input.departmentId ?? null },
      },
    });
    return row;
  });

  const inviteUrl = new URL("/accept-invitation", env.PUBLIC_APP_URL);
  inviteUrl.hash = rawToken;
  try {
    await sendSecurityEmail(
      email,
      "You are invited to SynapseOS",
      `You have been invited to join the SynapseOS workspace as ${role.name}. Use the secure link below within 7 days to activate your account:\n\n${inviteUrl.toString()}\n\nIf you were not expecting this invitation, you can ignore this email.`,
    );
  } catch (error) {
    await prisma.invitation.update({ where: { id: invitation.id }, data: { revokedAt: new Date() } });
    throw error;
  }
  return { message: "Invitation sent." };
}

export async function acceptInvitation(input: { token: string; name: string; password: string }) {
  const tokenHash = createHash("sha256").update(input.token).digest("hex");
  const now = new Date();
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash },
    select: { id: true, email: true, roleId: true, departmentId: true, expiresAt: true, acceptedAt: true, revokedAt: true },
  });
  if (!invitation || invitation.acceptedAt || invitation.revokedAt || invitation.expiresAt <= now) {
    throw new HttpError(400, "Invitation link is invalid or expired");
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.invitation.updateMany({
      where: { id: invitation.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
      data: { acceptedAt: now },
    });
    if (claimed.count !== 1) throw new HttpError(400, "Invitation link is invalid or expired");
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: invitation.email,
        passwordHash,
        status: "ACTIVE",
        departmentId: invitation.departmentId,
        roles: { create: { roleId: invitation.roleId } },
      },
      select: { id: true, name: true, email: true },
    });
    await tx.invitation.update({ where: { id: invitation.id }, data: { acceptedUserId: user.id } });
    await tx.auditLog.create({
      data: { actorId: user.id, action: "INVITATION_ACCEPTED", entityType: "User", entityId: user.id },
    });
    return { user, message: "Account activated. You can now sign in." };
  });
}

export async function updateUser(
  id: string,
  input: { name?: string; email?: string; departmentId?: string | null },
  actor: Actor,
) {
  assertUserManager(actor);
  if (input.departmentId && !(await prisma.department.findUnique({ where: { id: input.departmentId }, select: { id: true } }))) {
    throw new HttpError(400, "Selected department does not exist");
  }
  const data = {
    ...(input.name === undefined ? {} : { name: input.name }),
    ...(input.email === undefined ? {} : { email: input.email.toLowerCase() }),
    ...(input.departmentId === undefined ? {} : { departmentId: input.departmentId }),
  };
  return prisma.$transaction(async (tx) => {
    if (input.email) {
      const duplicate = await tx.user.findFirst({
        where: { id: { not: id }, email: { equals: input.email.toLowerCase(), mode: "insensitive" } },
        select: { id: true },
      });
      if (duplicate) throw new HttpError(409, "A user with this email already exists");
    }
    if (!(await tx.user.findUnique({ where: { id }, select: { id: true } }))) throw new HttpError(404, "User not found");
    const user = await tx.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        department: { select: { id: true, name: true } },
        roles: { select: { role: { select: { id: true, name: true } } } },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_PROFILE_UPDATED",
        entityType: "User",
        entityId: id,
        metadata: { changedFields: Object.keys(data) },
      },
    });
    return user;
  });
}

export async function getUserActivity(userId: string, take: number, actor: Actor) {
  assertUserManager(actor);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new HttpError(404, "User not found");
  const [audit, loginHistory] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where: { OR: [{ actorId: userId }, { entityType: "User", entityId: userId }] },
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.loginEvent.findMany({
      where: { userId },
      select: { id: true, email: true, success: true, ipAddress: true, userAgent: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take,
    }),
  ]);
  return { audit, loginHistory };
}

export async function listUserSessions(userId: string, actor: Actor) {
  assertUserManager(actor);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new HttpError(404, "User not found");
  return prisma.session.findMany({
    where: { userId },
    select: {
      id: true,
      createdAt: true,
      lastUsedAt: true,
      expiresAt: true,
      revokedAt: true,
      rememberMe: true,
      ipAddress: true,
      userAgent: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function revokeUserSession(userId: string, sessionId: string, actor: Actor) {
  assertUserManager(actor);
  return prisma.$transaction(async (tx) => {
    const session = await tx.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!session.count) throw new HttpError(404, "Active session not found");
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "USER_SESSION_REVOKED", entityType: "User", entityId: userId, metadata: { sessionId } },
    });
    return { userId, sessionId, revoked: true };
  });
}

export async function sendUserPasswordReset(userId: string, actor: Actor) {
  assertUserManager(actor);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, status: true } });
  if (!user) throw new HttpError(404, "User not found");
  if (user.status !== "ACTIVE") throw new HttpError(409, "Activate the account before sending a reset link");
  await requestPasswordReset(user.email, actor.id);
  return { message: "Password reset instructions sent." };
}

export async function updateUserStatus(id: string, status: UserStatus, actor: Actor) {
  assertUserManager(actor);
  if (id === actor.id && status !== "ACTIVE") throw new HttpError(400, "You cannot deactivate your own account");
  return prisma.$transaction(async (tx) => {
    if (status !== "ACTIVE") {
      const target = await tx.user.findUnique({
        where: { id },
        select: { status: true, roles: { select: { role: { select: { name: true } } } } },
      });
      if (!target) throw new HttpError(404, "User not found");
      if (target.status === "ACTIVE" && target.roles.some(({ role }) => role.name === "SUPER_ADMIN")) {
        await lockSuperAdminMembership(tx);
        const activeSuperAdmins = await tx.user.count({
          where: { status: "ACTIVE", roles: { some: { role: { name: "SUPER_ADMIN" } } } },
        });
        if (activeSuperAdmins <= 1) throw new HttpError(409, "The last active Super Admin cannot be deactivated");
      }
    }
    const user = await tx.user.update({
      where: { id },
      data: { status },
      select: { id: true, name: true, email: true, status: true },
    });
    if (status !== "ACTIVE") {
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    await tx.auditLog.create({
      data: { actorId: actor.id, action: `USER_STATUS_${status}`, entityType: "User", entityId: id },
    });
    return user;
  });
}

export async function listRoles(actor: Actor) {
  if (!actor.permissions.includes("company:manage") && !actor.permissions.includes("users:manage")) {
    throw new HttpError(403, "Role access is not allowed");
  }
  return prisma.role.findMany({
    include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  });
}

export async function listPermissions(actor: Actor) {
  if (!actor.permissions.includes("company:manage")) throw new HttpError(403, "Permission catalog access is not allowed");
  return prisma.permission.findMany({ orderBy: { key: "asc" } });
}

async function getApprovedPermissionChange(
  tx: Prisma.TransactionClient,
  approvalId: string,
  entityType: "Role" | "User",
  entityId: string,
  actor: Actor,
) {
  const approval = await tx.approvalRequest.findFirst({
    where: {
      id: approvalId,
      requestType: "PERMISSION_CHANGE",
      relatedEntityType: entityType,
      relatedEntityId: entityId,
      status: "APPROVED",
      appliedAt: null,
      requestedBy: { not: actor.id },
    },
  });
  if (!approval) throw new HttpError(409, "A distinct, approved, unused permission-change request is required");
  return approval;
}

export async function replaceRolePermissions(
  roleId: string,
  input: { permissionIds: string[]; approvalId: string },
  actor: Actor,
) {
  if (!actor.permissions.includes("company:manage")) throw new HttpError(403, "Role permission management is not allowed");
  const permissionIds = [...new Set(input.permissionIds)];
  return prisma.$transaction(async (tx) => {
    const role = await tx.role.findUnique({ where: { id: roleId }, select: { id: true } });
    if (!role) throw new HttpError(404, "Role not found");
    const approval = await getApprovedPermissionChange(tx, input.approvalId, "Role", roleId, actor);
    const count = await tx.permission.count({ where: { id: { in: permissionIds } } });
    if (count !== permissionIds.length) throw new HttpError(400, "One or more permission IDs are invalid");
    await tx.rolePermission.deleteMany({ where: { roleId } });
    if (permissionIds.length > 0) {
      await tx.rolePermission.createMany({ data: permissionIds.map((permissionId) => ({ roleId, permissionId })) });
    }
    await tx.approvalRequest.update({ where: { id: approval.id }, data: { appliedAt: new Date() } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "ROLE_PERMISSIONS_REPLACED",
        entityType: "Role",
        entityId: roleId,
        metadata: { approvalId: approval.id, permissionIds },
      },
    });
    return tx.role.findUniqueOrThrow({
      where: { id: roleId },
      include: { permissions: { include: { permission: true } } },
    });
  });
}

export async function assignUserRole(
  userId: string,
  roleId: string,
  approvalId: string,
  actor: Actor,
) {
  assertUserManager(actor);
  if (userId === actor.id) throw new HttpError(403, "You cannot change your own roles");
  return prisma.$transaction(async (tx) => {
    const [user, role] = await Promise.all([
      tx.user.findUnique({ where: { id: userId }, select: { id: true, roles: { select: { roleId: true } } } }),
      tx.role.findUnique({ where: { id: roleId }, select: { id: true, name: true } }),
    ]);
    if (!user || !role) throw new HttpError(404, "User or role not found");
    assertCanGrantRole(actor, role.name);
    if (user.roles.some(({ roleId: assignedRoleId }) => assignedRoleId === roleId)) {
      throw new HttpError(409, "This role is already assigned to the user");
    }
    const approval = await getApprovedPermissionChange(tx, approvalId, "User", userId, actor);
    if (!approval.title.toLowerCase().includes(role.name.toLowerCase())) {
      throw new HttpError(409, "The approved request does not match the requested role assignment");
    }
    await tx.userRole.create({ data: { userId, roleId } });
    await tx.approvalRequest.update({ where: { id: approval.id }, data: { appliedAt: new Date() } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_ROLE_ASSIGNED",
        entityType: "User",
        entityId: userId,
        metadata: { roleId, roleName: role.name, approvalId: approval.id },
      },
    });
    return { userId, role };
  });
}

export async function removeUserRole(
  userId: string,
  roleId: string,
  approvalId: string,
  actor: Actor,
) {
  assertUserManager(actor);
  if (userId === actor.id) throw new HttpError(403, "You cannot change your own roles");
  return prisma.$transaction(async (tx) => {
    const [user, role] = await Promise.all([
      tx.user.findUnique({
        where: { id: userId },
        select: { id: true, status: true, roles: { select: { roleId: true, role: { select: { name: true } } } } },
      }),
      tx.role.findUnique({ where: { id: roleId }, select: { id: true, name: true } }),
    ]);
    if (!user || !role) throw new HttpError(404, "User or role not found");
    if (!user.roles.some((item) => item.roleId === roleId)) throw new HttpError(404, "Role is not assigned to this user");
    assertCanGrantRole(actor, role.name);
    if (user.roles.length === 1) throw new HttpError(409, "A user must retain at least one role");
    if (role.name === "SUPER_ADMIN" && user.status === "ACTIVE") {
      await lockSuperAdminMembership(tx);
      const activeSuperAdmins = await tx.user.count({
        where: { status: "ACTIVE", roles: { some: { role: { name: "SUPER_ADMIN" } } } },
      });
      if (activeSuperAdmins <= 1) throw new HttpError(409, "The last active Super Admin role cannot be removed");
    }
    const approval = await getApprovedPermissionChange(tx, approvalId, "User", userId, actor);
    const title = approval.title.toLowerCase();
    if (!title.includes(role.name.toLowerCase()) || !/remove|revoke/.test(title)) {
      throw new HttpError(409, "The approved request must identify this role removal");
    }
    await tx.userRole.delete({ where: { userId_roleId: { userId, roleId } } });
    await tx.approvalRequest.update({ where: { id: approval.id }, data: { appliedAt: new Date() } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_ROLE_REMOVED",
        entityType: "User",
        entityId: userId,
        metadata: { roleId, roleName: role.name, approvalId: approval.id },
      },
    });
    return { userId, role, removed: true };
  });
}

export async function listAuditLogs(actor: Actor, take: number) {
  if (!isAdministrator(actor)) throw new HttpError(403, "Audit access is not allowed");
  if (!Number.isInteger(take) || take < 1 || take > 200) throw new HttpError(400, "Invalid audit page size");
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function listAgents(actor: Actor) {
  assertAdministrator(actor);
  return prisma.agent.findMany({
    include: { tools: { orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  });
}

export async function createAgent(
  input: { name: string; description?: string; systemPrompt: string },
  actor: Actor,
) {
  assertAdministrator(actor);
  return prisma.$transaction(async (tx) => {
    const agent = await tx.agent.create({ data: input });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "AGENT_CREATED", entityType: "Agent", entityId: agent.id },
    });
    return agent;
  });
}

export async function updateAgent(
  id: string,
  input: { description?: string | null; systemPrompt?: string; isActive?: boolean },
  actor: Actor,
) {
  assertAdministrator(actor);
  return prisma.$transaction(async (tx) => {
    const agent = await tx.agent.update({ where: { id }, data: input });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "AGENT_UPDATED", entityType: "Agent", entityId: id },
    });
    return agent;
  });
}

export async function upsertAgentTool(
  agentId: string,
  name: string,
  input: { permissionKey: string; inputSchema: Record<string, Prisma.JsonValue>; isActive: boolean },
  actor: Actor,
) {
  assertAdministrator(actor);
  const permission = await prisma.permission.findUnique({ where: { key: input.permissionKey }, select: { key: true } });
  if (!permission) throw new HttpError(400, "Agent tool must reference a registered permission");
  return prisma.$transaction(async (tx) => {
    const tool = await tx.agentTool.upsert({
      where: { agentId_name: { agentId, name } },
      create: {
        agentId,
        name,
        permissionKey: input.permissionKey,
        inputSchema: input.inputSchema as Prisma.InputJsonValue,
        isActive: input.isActive,
      },
      update: {
        permissionKey: input.permissionKey,
        inputSchema: input.inputSchema as Prisma.InputJsonValue,
        isActive: input.isActive,
      },
    });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "AGENT_TOOL_CONFIGURED", entityType: "AgentTool", entityId: tool.id },
    });
    return tool;
  });
}

export async function deleteAgentTool(agentId: string, name: string, actor: Actor) {
  assertAdministrator(actor);
  await prisma.$transaction(async (tx) => {
    const tool = await tx.agentTool.findUnique({ where: { agentId_name: { agentId, name } } });
    if (!tool) throw new HttpError(404, "Agent tool not found");
    await tx.agentTool.delete({ where: { id: tool.id } });
    await tx.auditLog.create({
      data: { actorId: actor.id, action: "AGENT_TOOL_DELETED", entityType: "AgentTool", entityId: tool.id },
    });
  });
  return { agentId, name, deleted: true };
}
