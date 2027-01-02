"use client";

import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { SessionContext } from "@/shared/auth/session-context";
import {
  clearSessionHint,
  hasSessionHint,
  REQUIRES_LOGIN_EVENT,
  setSessionHint,
} from "@/shared/config/auth-session.config";
import { ApiError } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { clearResourceCache } from "@/shared/utils/resource-cache";
import type { AuthState, User } from "../auth.types";
import { authService } from "../services/auth.service";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const PII_STORAGE_KEYS = [
  "fc_whatsapp_templates_v1",
  "fc_role_permissions_v1",
  "fc_user_profile_meta_v1",
  "fc_dashboard_appearance_v1",
  "fc_company_settings",
] as const;

function clearLocalSessionData(): void {
  clearSessionHint();
  if (typeof window === "undefined") return;
  try {
    for (const key of PII_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
    const avatarKeys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index++) {
      const key = window.localStorage.key(index);
      if (key?.startsWith("fc_user_avatar_")) avatarKeys.push(key);
    }
    for (const key of avatarKeys) {
      window.localStorage.removeItem(key);
    }
  } catch {}
}

interface LoginResult {
  success: boolean;
  error?: string;
  requiresOTP?: boolean;
}

type SessionStatus =
  "checking" | "authenticated" | "anonymous" | "unavailable" | "logout-failed";

interface AuthContextType extends AuthState {
  sessionStatus: SessionStatus;
  sessionError: string | null;
  retrySession: () => Promise<void>;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<LoginResult>;
  verifyOTP: (otp: string) => Promise<LoginResult>;
  resendOTP: () => Promise<LoginResult>;
  logout: () => Promise<void>;
  clearLocalSession: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({
  children,
  attemptRefresh = true,
}: {
  children: ReactNode;
  attemptRefresh?: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("checking");
  const [sessionError, setSessionError] = useState<string | null>(null);
  const sessionRequest = useRef(0);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const pendingRememberMe = useRef<boolean>(false);

  const sessionUserId = useRef<string | null>(null);
  const updateSessionUser = useCallback((next: User | null) => {
    const nextId = next?.id ?? null;
    if (sessionUserId.current !== nextId) clearResourceCache();
    sessionUserId.current = nextId;
    setUser(next);
  }, []);

  const resetSessionState = useCallback(
    (clearStorage: boolean) => {
      sessionRequest.current++;
      clearResourceCache();
      if (clearStorage) clearLocalSessionData();
      else clearSessionHint();
      updateSessionUser(null);
      setIsAuthenticated(false);
      setSessionStatus("anonymous");
      setSessionError(null);
      setPendingEmail(null);
      pendingRememberMe.current = false;
      setIsLoading(false);
    },
    [updateSessionUser],
  );

  const checkSession = useCallback(
    (isActive: () => boolean = () => true): Promise<void> => {
      const request = ++sessionRequest.current;
      const allowRefresh = attemptRefresh && hasSessionHint();
      return authService
        .checkStatus({ skipAuthRefresh: !allowRefresh })
        .then((userData) => {
          if (!isActive() || request !== sessionRequest.current) return;
          if (!userData) {
            resetSessionState(true);
            return;
          }
          updateSessionUser(userData);
          setIsAuthenticated(true);
          setSessionStatus("authenticated");
          setSessionHint();
        })
        .catch((err) => {
          if (!isActive() || request !== sessionRequest.current) return;
          if (err instanceof ApiError && err.statusCode === 401) {
            resetSessionState(true);
            return;
          }
          if (err instanceof ApiError && err.statusCode === 429) {
            setSessionStatus("unavailable");
            setSessionError(
              "Demasiados intentos al comprobar tu sesión. Esperá unos instantes e intentá nuevamente.",
            );
            return;
          }
          setSessionStatus("unavailable");
          setSessionError(
            "No pudimos comprobar tu sesión. Comprueba tu conexión e intenta nuevamente.",
          );
        })
        .finally(() => {
          if (isActive() && request === sessionRequest.current)
            setIsLoading(false);
        });
    },
    [attemptRefresh, resetSessionState, updateSessionUser],
  );

  const retrySession = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setSessionStatus("checking");
    setSessionError(null);
    await checkSession();
  }, [checkSession]);

  useIsomorphicLayoutEffect(() => {
    setIsLoading(true);
    setSessionStatus("checking");
    setSessionError(null);
  }, [checkSession]);

  useEffect(() => {
    let active = true;
    void checkSession(() => active);
    return () => {
      active = false;
    };
  }, [checkSession]);

  useEffect(() => {
    const handleRequiresLogin = () => {
      resetSessionState(true);
    };
    window.addEventListener(REQUIRES_LOGIN_EVENT, handleRequiresLogin);
    return () => {
      window.removeEventListener(REQUIRES_LOGIN_EVENT, handleRequiresLogin);
    };
  }, [resetSessionState]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      rememberMe: boolean = false,
    ): Promise<LoginResult> => {
      sessionRequest.current++;
      setSessionError(null);
      setError(null);
      setIsLoading(true);
      try {
        const response = await authService.login(email, password, rememberMe);

        if (response.requiresOTP) {
          setPendingEmail(response.email ?? email);
          pendingRememberMe.current = rememberMe;
          setIsLoading(false);
          return { success: true, requiresOTP: true };
        }

        if (response.user) {
          setSessionHint();
          updateSessionUser(response.user);
          setIsAuthenticated(true);
          setSessionStatus("authenticated");
        }
        setIsLoading(false);
        return { success: true };
      } catch (err) {
        const errorMsg = getErrorMessage(err, "Error al iniciar sesión");
        setError(errorMsg);
        setIsLoading(false);
        return { success: false, error: errorMsg };
      }
    },
    [updateSessionUser],
  );

  const verifyOTP = useCallback(
    async (otp: string): Promise<LoginResult> => {
      if (!pendingEmail) {
        const errorMsg = "No hay email pendiente para verificar";
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      sessionRequest.current++;
      setSessionError(null);
      setError(null);
      setIsLoading(true);
      try {
        const response = await authService.verifyOTP(
          pendingEmail,
          otp,
          pendingRememberMe.current,
        );

        if (response.user) {
          setSessionHint();
          updateSessionUser(response.user);
          setIsAuthenticated(true);
          setSessionStatus("authenticated");
          setPendingEmail(null);
          pendingRememberMe.current = false;
        }
        setIsLoading(false);
        return { success: true };
      } catch (err) {
        const errorMsg = getErrorMessage(err, "Código OTP inválido");
        setError(errorMsg);
        setIsLoading(false);
        return { success: false, error: errorMsg };
      }
    },
    [pendingEmail, updateSessionUser],
  );

  const resendOTP = useCallback(async (): Promise<LoginResult> => {
    if (!pendingEmail) {
      const errorMsg = "No hay email pendiente";
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }

    setError(null);
    try {
      await authService.resendOTP(pendingEmail);
      return { success: true };
    } catch (err) {
      const errorMsg = getErrorMessage(err, "Error al reenviar código");
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }
  }, [pendingEmail]);

  const logout = useCallback(async (): Promise<void> => {
    sessionRequest.current++;
    setSessionError(null);
    try {
      await authService.logout();
    } catch (err) {
      setSessionStatus("logout-failed");
      setSessionError(
        "No se pudo cerrar la sesión en el servidor. Puede seguir activa. Reintenta para confirmar el cierre.",
      );
      throw err;
    }
    resetSessionState(true);
  }, [resetSessionState]);

  const clearLocalSession = useCallback(() => {
    resetSessionState(true);
  }, [resetSessionState]);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      sessionStatus,
      sessionError,
      retrySession,
      isAuthenticated,
      isLoading,
      error,
      login,
      verifyOTP,
      resendOTP,
      logout,
      clearLocalSession,
      refreshUser: retrySession,
    }),
    [
      user,
      sessionStatus,
      sessionError,
      retrySession,
      isAuthenticated,
      isLoading,
      error,
      login,
      verifyOTP,
      resendOTP,
      logout,
      clearLocalSession,
    ],
  );

  return (
    <AuthContext value={value}>
      <SessionContext value={value}>{children}</SessionContext>
    </AuthContext>
  );
}

export function useAuth(): AuthContextType {
  const context = use(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe usarse dentro de auth-provider");
  }
  return context;
}

export function useOptionalAuth(): AuthContextType | undefined {
  return use(AuthContext);
}
