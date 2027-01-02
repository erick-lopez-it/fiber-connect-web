export type UserRole = "SUPER_ADMIN" | "ADMIN";
export type DashboardAccent =
  "steel" | "sage" | "sand" | "lavender" | "terracotta";
export type DashboardDensity = "comfortable" | "compact";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  image?: string | null;
  jobTitle?: string | null;
  phone?: string | null;
  dashboardAccent?: DashboardAccent;
  dashboardDensity?: DashboardDensity;
  reducedMotion?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
