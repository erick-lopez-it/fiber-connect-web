"use client";

import { createContext, use } from "react";
import type { AuthUser } from "./auth.types";

export interface SessionContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  clearLocalSession: () => void;
}

export const SessionContext = createContext<SessionContextValue | undefined>(
  undefined,
);

export function useSession(): SessionContextValue {
  const context = use(SessionContext);
  if (context === undefined) {
    throw new Error("useSession debe usarse dentro de AuthProvider");
  }
  return context;
}

export function useOptionalSession(): SessionContextValue | undefined {
  return use(SessionContext);
}
