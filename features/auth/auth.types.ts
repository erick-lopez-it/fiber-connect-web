import type {
  AuthUser,
  DashboardAccent,
  DashboardDensity,
  UserRole,
} from "@/shared/auth/auth.types";

export type {
  AuthUser,
  AuthUser as User,
  DashboardAccent,
  DashboardDensity,
  UserRole,
};

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface OTPVerification {
  email: string;
  code: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface AuthSession {
  id: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  rememberMe: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  isActive: boolean;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  createdById?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CreatedApiKey extends ApiKeyRecord {
  plainTextKey: string;
}
