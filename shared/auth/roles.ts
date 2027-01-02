import type { UserRole } from "./auth.types";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Administrador",
};

export const getRoleLabel = (role: string): string => {
  return USER_ROLE_LABELS[role as UserRole] || role;
};

export const getRoleColor = (role: string): string => {
  const colors: Record<UserRole, string> = {
    SUPER_ADMIN: "role-super-admin",
    ADMIN: "role-admin",
  };
  return colors[role as UserRole] || "role-admin";
};
