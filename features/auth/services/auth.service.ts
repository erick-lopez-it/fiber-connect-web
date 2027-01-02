import { API_CONFIG } from "@/shared/config/api.config";
import { ApiError, apiClient } from "@/shared/utils/api-client";
import {
  loginResponseSchema,
  meResponseSchema,
  resendOtpResponseSchema,
  sessionResponseSchema,
} from "../auth.schemas";
import type {
  ApiKeyRecord,
  AuthSession,
  CreatedApiKey,
  User,
} from "../auth.types";

interface LoginResponse {
  user?: User;
  requiresOTP?: boolean;
  email?: string;
}

interface AuthResponse {
  user: User;
}

export const authService = {
  async checkStatus(options?: {
    skipAuthRefresh?: boolean;
  }): Promise<User | null> {
    try {
      const response = await apiClient<User | AuthResponse>(
        API_CONFIG.ENDPOINTS.AUTH.ME,
        {
          schema: meResponseSchema,
          skipAuthRefresh: options?.skipAuthRefresh,
        },
      );
      if ("user" in response) {
        return response.user ?? null;
      }
      return response ?? null;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) return null;
      throw error;
    }
  },

  async login(
    email: string,
    password: string,
    _rememberMe: boolean = false,
  ): Promise<LoginResponse> {
    const res = await apiClient<
      | { requiresOtp: true; email: string }
      | { requiresOTP: true; email?: string; challenge?: string }
      | AuthResponse
    >(API_CONFIG.ENDPOINTS.AUTH.LOGIN, {
      method: "POST",
      body: { email, password },
      schema: loginResponseSchema,
      skipAuthRefresh: true,
    });

    if ("requiresOtp" in res && res.requiresOtp) {
      return { requiresOTP: true, email: res.email };
    }
    if ("requiresOTP" in res && res.requiresOTP) {
      return { requiresOTP: true, email: res.email ?? email };
    }
    if ("user" in res) {
      return { user: res.user };
    }
    return {};
  },

  async verifyOTP(
    email: string,
    otp: string,
    rememberMe: boolean = false,
  ): Promise<AuthResponse> {
    return apiClient<AuthResponse>(API_CONFIG.ENDPOINTS.AUTH.VERIFY_OTP, {
      method: "POST",
      body: { email, code: otp, rememberMe },
      schema: sessionResponseSchema,
      skipAuthRefresh: true,
    });
  },

  async resendOTP(email: string): Promise<{ sent: boolean }> {
    const res = await apiClient<{ sent?: boolean }>(
      API_CONFIG.ENDPOINTS.AUTH.RESEND_OTP,
      {
        method: "POST",
        body: { email },
        schema: resendOtpResponseSchema,
        skipAuthRefresh: true,
      },
    );
    return { sent: Boolean(res.sent ?? true) };
  },

  async logout(): Promise<void> {
    await apiClient(API_CONFIG.ENDPOINTS.AUTH.LOGOUT, {
      method: "POST",
      body: {},
      skipAuthRefresh: true,
    });
  },

  async logoutAll(): Promise<{ revokedAll?: boolean; revokedCount?: number }> {
    return apiClient<{ revokedAll?: boolean; revokedCount?: number }>(
      API_CONFIG.ENDPOINTS.AUTH.LOGOUT_ALL,
      {
        method: "POST",
        body: {},
        skipAuthRefresh: true,
      },
    );
  },

  async forgotPassword(email: string): Promise<{ sent?: boolean }> {
    return apiClient<{ sent?: boolean }>(
      API_CONFIG.ENDPOINTS.AUTH.PASSWORD_RESET,
      {
        method: "POST",
        body: { email },
        skipAuthRefresh: true,
      },
    );
  },

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<{ reset?: boolean }> {
    return apiClient<{ reset?: boolean }>(
      API_CONFIG.ENDPOINTS.AUTH.PASSWORD_RESET_CONFIRM,
      {
        method: "POST",
        body: { email, code, newPassword },
        skipAuthRefresh: true,
      },
    );
  },

  async getSessions(): Promise<AuthSession[]> {
    return apiClient<AuthSession[]>(API_CONFIG.ENDPOINTS.AUTH.SESSIONS);
  },

  async revokeSession(id: string): Promise<void> {
    await apiClient(`${API_CONFIG.ENDPOINTS.AUTH.SESSIONS}/${id}`, {
      method: "DELETE",
    });
  },

  async getApiKeys(): Promise<ApiKeyRecord[]> {
    return apiClient<ApiKeyRecord[]>(API_CONFIG.ENDPOINTS.AUTH.API_KEYS);
  },

  async createApiKey(input: {
    name: string;
    scopes: string[];
    expiresAt?: string;
  }): Promise<CreatedApiKey> {
    return apiClient<CreatedApiKey>(API_CONFIG.ENDPOINTS.AUTH.API_KEYS, {
      method: "POST",
      body: input,
    });
  },

  async revokeApiKey(id: string): Promise<void> {
    await apiClient(`${API_CONFIG.ENDPOINTS.AUTH.API_KEYS}/${id}`, {
      method: "DELETE",
    });
  },
};
