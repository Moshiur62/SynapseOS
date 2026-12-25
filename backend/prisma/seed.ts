import "dotenv/config";
import { PrismaClient, type Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { env } from "../src/config/env";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});
const roleNames = [
  "SUPER_ADMIN",
  "CEO",
  "ADMIN",
  "HR_MANAGER",
  "PROJECT_MANAGER",
  "TEAM_LEADER",
  "TEAM_LEAD",
  "DEVELOPER",
  "QA_ENGINEER",
  "FINANCE_MANAGER",
  "EMPLOYEE",
];
const allWorkspaceRoles = roleNames;
const administrators = ["SUPER_ADMIN", "CEO", "ADMIN"];
const permissionDefinitions: Record<string, string[]> = {
  "ai:use": allWorkspaceRoles,
  "employees:read": [...administrators, "HR_MANAGER"],
  "employees:write": [...administrators, "HR_MANAGER"],
  "projects:read": allWorkspaceRoles,
  "projects:write": [...administrators, "PROJECT_MANAGER"],
  "tasks:read": allWorkspaceRoles,
  "tasks:create": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD"],
  "tasks:update": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD", "DEVELOPER"],
  "tasks:assign": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD"],
  "tasks:delete": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD"],
  "tasks:transition": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD", "DEVELOPER", "QA_ENGINEER"],
  "approvals:read": allWorkspaceRoles,
  "approvals:request": allWorkspaceRoles,
  "approvals:decide": [...administrators, "HR_MANAGER", "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD", "FINANCE_MANAGER"],
  "dashboard:read": allWorkspaceRoles,
  "hr:read": [...administrators, "HR_MANAGER"],
  "hr:write": [...administrators, "HR_MANAGER"],
  "hr:attendance:write": allWorkspaceRoles,
  "hr:leave:request": allWorkspaceRoles,
  "hr:leave:decide": [...administrators, "HR_MANAGER"],
  "qa:read": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD", "DEVELOPER", "QA_ENGINEER"],
  "qa:write": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD", "QA_ENGINEER"],
  "finance:read": [...administrators, "FINANCE_MANAGER"],
  "finance:write": [...administrators, "FINANCE_MANAGER"],
  "finance:expense:read": allWorkspaceRoles,
  "finance:expense:submit": allWorkspaceRoles,
  "finance:payroll:read": [...administrators, "FINANCE_MANAGER"],
  "finance:payroll:write": [...administrators, "FINANCE_MANAGER"],
  "workflow:read": allWorkspaceRoles,
  "workflow:write": [...administrators, "PROJECT_MANAGER"],
  "notifications:read": allWorkspaceRoles,
  "notifications:write": allWorkspaceRoles,
  "documents:read": allWorkspaceRoles,
  "documents:write": [...administrators, "PROJECT_MANAGER", "TEAM_LEADER", "TEAM_LEAD", "DEVELOPER"],
  "departments:read": [...administrators, "HR_MANAGER"],
  "departments:write": [...administrators, "HR_MANAGER"],
  "company:manage": administrators,
  "users:manage": administrators,
  "agents:manage": administrators,
  "audit:read": administrators,
};

async function main() {
  const roles: Role[] = [];
  for (const name of roleNames) {
    roles.push(await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description: `${name.replaceAll("_", " ")} workspace role` },
    }));
  }
  const rolesByName = new Map(roles.map((role) => [role.name, role]));

  const departments = [
    "Engineering",
    "Quality Assurance",
    "Human Resources",
    "Finance",
    "Operations",
    "Product & Design",
  ];
  for (const name of departments) {
    await prisma.department.upsert({ where: { name }, update: {}, create: { name } });
  }

  const permissions = [];
  for (const [key] of Object.entries(permissionDefinitions)) {
    permissions.push(await prisma.permission.upsert({
      where: { key },
      update: { label: key },
      create: { key, label: key },
    }));
  }
  const permissionsByKey = new Map(permissions.map((permission) => [permission.key, permission]));
  const rolePermissionRows = Object.entries(permissionDefinitions).flatMap(([key, permittedRoles]) =>
    permittedRoles.flatMap((roleName) => {
      const role = rolesByName.get(roleName);
      const permission = permissionsByKey.get(key);
      return role && permission ? [{ roleId: role.id, permissionId: permission.id }] : [];
    }),
  );
  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId: { in: roles.map((role) => role.id) } } });
    await tx.rolePermission.createMany({ data: rolePermissionRows, skipDuplicates: true });
  });

  if (process.env.NODE_ENV === "production" && !process.env.SEED_ADMIN_PASSWORD) {
    throw new Error("SEED_ADMIN_PASSWORD must be set before seeding in production");
  }
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@synapseos.local";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";
  const adminRole = rolesByName.get("ADMIN");
  const superAdminRole = rolesByName.get("SUPER_ADMIN");
  if (!adminRole || !superAdminRole) throw new Error("Administrator roles were not seeded");

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: process.env.SEED_ADMIN_PASSWORD
      ? { name: "SynapseOS Admin", passwordHash }
      : {},
    create: {
      name: "SynapseOS Admin",
      email,
      passwordHash,
      roles: { create: { roleId: adminRole.id } },
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: superAdminRole.id } },
    update: {},
    create: { userId: admin.id, roleId: superAdminRole.id },
  });
  console.log(`Seed completed. Super Admin: ${admin.email}. Change the seed password before production.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
