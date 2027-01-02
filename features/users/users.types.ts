import type { UserRole } from "@/shared/auth/auth.types";

export type { UserRole };

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface UserCreateInput {
  email: string;
  name?: string;
  password: string;
  role?: UserRole;
}

export interface UserUpdateInput {
  name?: string;
  password?: string;
  role?: UserRole;
}
