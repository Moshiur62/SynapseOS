import type { NextFunction, Request, Response } from "express";
import { getPathParam } from "../../shared/request-params";
import * as service from "./admin.service";
import {
  agentCreateSchema,
  agentToolSchema,
  agentUpdateSchema,
  companySchema,
  companyUpdateSchema,
  departmentSchema,
  inviteUserSchema,
  rolePermissionsSchema,
  updateUserSchema,
  userRoleSchema,
  userListSchema,
  userActivitySchema,
  userStatusSchema,
} from "./admin.validation";

export async function departments(req: Request, res: Response, next: NextFunction) {
  try { res.json(await service.listDepartments(req.user!)); } catch (error) { next(error); }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await service.createDepartment(departmentSchema.parse(req.body), req.user!)); }
  catch (error) { next(error); }
}

export async function updateDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.updateDepartment(
      getPathParam(req, "id"),
      departmentSchema.parse(req.body),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function companies(req: Request, res: Response, next: NextFunction) {
  try { res.json(await service.listCompanies(req.user!)); } catch (error) { next(error); }
}

export async function createCompany(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await service.createCompany(companySchema.parse(req.body), req.user!)); }
  catch (error) { next(error); }
}

export async function updateCompany(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.updateCompany(
      getPathParam(req, "id"),
      companyUpdateSchema.parse(req.body),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function users(req: Request, res: Response, next: NextFunction) {
  try {
    const query = userListSchema.parse(req.query);
    res.json(await service.listUsers(query, req.user!));
  } catch (error) { next(error); }
}

export async function inviteUser(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(202).json(await service.inviteUser(inviteUserSchema.parse(req.body), req.user!));
  } catch (error) { next(error); }
}

export async function updateUser(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.updateUser(
      getPathParam(req, "id"),
      updateUserSchema.parse(req.body),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function userActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const { take } = userActivitySchema.parse(req.query);
    res.json(await service.getUserActivity(getPathParam(req, "id"), take, req.user!));
  } catch (error) { next(error); }
}

export async function userSessions(req: Request, res: Response, next: NextFunction) {
  try { res.json(await service.listUserSessions(getPathParam(req, "id"), req.user!)); }
  catch (error) { next(error); }
}

export async function revokeUserSession(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.revokeUserSession(
      getPathParam(req, "id"),
      getPathParam(req, "sessionId"),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function resetUserPassword(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(202).json(await service.sendUserPasswordReset(getPathParam(req, "id"), req.user!));
  } catch (error) { next(error); }
}

export async function updateUserStatus(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.updateUserStatus(
      getPathParam(req, "id"),
      userStatusSchema.parse(req.body).status,
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function roles(req: Request, res: Response, next: NextFunction) {
  try { res.json(await service.listRoles(req.user!)); } catch (error) { next(error); }
}

export async function permissions(req: Request, res: Response, next: NextFunction) {
  try { res.json(await service.listPermissions(req.user!)); } catch (error) { next(error); }
}

export async function replaceRolePermissions(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.replaceRolePermissions(
      getPathParam(req, "id"),
      rolePermissionsSchema.parse(req.body),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function assignUserRole(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await service.assignUserRole(
      getPathParam(req, "userId"),
      getPathParam(req, "roleId"),
      userRoleSchema.parse(req.body).approvalId,
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function removeUserRole(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.removeUserRole(
      getPathParam(req, "userId"),
      getPathParam(req, "roleId"),
      userRoleSchema.parse(req.body).approvalId,
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function audit(req: Request, res: Response, next: NextFunction) {
  try {
    const rawTake = req.query.take;
    const take = rawTake === undefined ? 100 : typeof rawTake === "string" ? Number(rawTake) : NaN;
    res.json(await service.listAuditLogs(req.user!, take));
  } catch (error) { next(error); }
}

export async function agents(req: Request, res: Response, next: NextFunction) {
  try { res.json(await service.listAgents(req.user!)); } catch (error) { next(error); }
}

export async function createAgent(req: Request, res: Response, next: NextFunction) {
  try { res.status(201).json(await service.createAgent(agentCreateSchema.parse(req.body), req.user!)); }
  catch (error) { next(error); }
}

export async function updateAgent(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.updateAgent(
      getPathParam(req, "id"),
      agentUpdateSchema.parse(req.body),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function upsertAgentTool(req: Request, res: Response, next: NextFunction) {
  try {
    const name = getPathParam(req, "name");
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(name)) {
      return res.status(400).json({ message: "Invalid tool name" });
    }
    res.json(await service.upsertAgentTool(
      getPathParam(req, "id"),
      name,
      agentToolSchema.parse(req.body),
      req.user!,
    ));
  } catch (error) { next(error); }
}

export async function deleteAgentTool(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.deleteAgentTool(
      getPathParam(req, "id"),
      getPathParam(req, "name"),
      req.user!,
    ));
  } catch (error) { next(error); }
}
