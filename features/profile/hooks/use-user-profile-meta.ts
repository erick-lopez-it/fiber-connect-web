"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiPatch } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";

export interface UserProfileMeta {
  jobTitle: string;
  phone: string;
}

export interface UserProfileMetaSaveResult {
  ok: boolean;
  error?: string;
}

export const USER_PROFILE_META_KEY = "fc_user_profile_meta_v1";
const USER_PROFILE_META_EVENT = "fc-user-profile-meta-change";

export const DEFAULT_USER_PROFILE_META: UserProfileMeta = {
  jobTitle: "",
  phone: "",
};

function getKey(userId?: string): string {
  return userId || "local";
}

function readAllMeta(): Record<string, Partial<UserProfileMeta>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(USER_PROFILE_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<UserProfileMeta>>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readUserProfileMeta(userId?: string): UserProfileMeta {
  const all = readAllMeta();
  const entry = all[getKey(userId)];
  return {
    ...DEFAULT_USER_PROFILE_META,
    ...entry,
  };
}

export function saveUserProfileMeta(
  userId: string | undefined,
  next: UserProfileMeta,
): void {
  if (typeof window === "undefined") return;
  try {
    const all = readAllMeta();
    all[getKey(userId)] = next;
    window.localStorage.setItem(USER_PROFILE_META_KEY, JSON.stringify(all));
    window.dispatchEvent(new Event(USER_PROFILE_META_EVENT));
  } catch {}
}

export function useUserProfileMeta(userId?: string) {
  const auth = useOptionalSession();
  const [meta, setMeta] = useState<UserProfileMeta>(() => {
    const stored = readUserProfileMeta(userId);
    return {
      jobTitle: auth?.user?.jobTitle ?? stored.jobTitle,
      phone: auth?.user?.phone ?? stored.phone,
    };
  });
  const metaRef = useRef(meta);
  metaRef.current = meta;

  useEffect(() => {
    if (
      auth?.user &&
      (auth.user.jobTitle !== undefined || auth.user.phone !== undefined)
    ) {
      const synced: UserProfileMeta = {
        jobTitle: auth.user.jobTitle ?? "",
        phone: auth.user.phone ?? "",
      };
      saveUserProfileMeta(userId, synced);
      setMeta(synced);
    }
  }, [auth?.user, userId]);

  useEffect(() => {
    const sync = () => setMeta(readUserProfileMeta(userId));
    sync();
    window.addEventListener(USER_PROFILE_META_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(USER_PROFILE_META_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [userId]);

  const saveMeta = useCallback(
    async (next: UserProfileMeta): Promise<UserProfileMetaSaveResult> => {
      const previous = metaRef.current;
      saveUserProfileMeta(userId, next);
      setMeta(next);
      if (!auth?.isAuthenticated) return { ok: true };

      try {
        await apiPatch(API_CONFIG.ENDPOINTS.AUTH.PROFILE, {
          jobTitle: next.jobTitle || null,
          phone: next.phone || null,
        });
        return { ok: true };
      } catch (err) {
        saveUserProfileMeta(userId, previous);
        setMeta(previous);
        return {
          ok: false,
          error: getErrorMessage(err, "No se pudo guardar el perfil"),
        };
      }
    },
    [auth?.isAuthenticated, userId],
  );

  return {
    meta,
    saveMeta,
  };
}
