"use client";

import { useCallback, useEffect, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet, apiPatch, apiPut } from "@/shared/utils/api-client";
import type { UserRole } from "./auth.types";
import {
  DEFAULT_ADMIN_PERMISSIONS,
  EMPTY_ADMIN_PERMISSIONS,
  hasModulePermission,
  PERMISSION_MODULES,
  type PermissionModuleId,
  ROLE_PERMISSION_PRESETS,
  type RolePermissionMap,
  type RolePresetId,
} from "./permissions";
import { useOptionalSession } from "./session-context";

export const ROLE_PERMISSIONS_KEY = "fc_role_permissions_v1";
const ROLE_PERMISSIONS_EVENT = "fc-role-permissions-change";

const permissionsInFlight = new Map<
  string,
  Promise<RolePermissionMap | null>
>();
let permissionsFetchedForUser: string | null = null;
let currentPermissionsUserId: string | null = null;

function resetPermissionsCache() {
  permissionsInFlight.clear();
  permissionsFetchedForUser = null;
  currentPermissionsUserId = null;
}

function normalizeAdminPermissions(
  raw: Partial<RolePermissionMap> | null | undefined,
): RolePermissionMap {
  const next: RolePermissionMap = { ...EMPTY_ADMIN_PERMISSIONS };
  if (!raw) return next;
  for (const mod of PERMISSION_MODULES) {
    if (!mod.adminEditable) {
      next[mod.id] = false;
    } else if (typeof raw[mod.id] === "boolean") {
      next[mod.id] = Boolean(raw[mod.id]);
    }
  }
  return next;
}

export function readAdminPermissions(): RolePermissionMap {
  if (typeof window === "undefined") return { ...EMPTY_ADMIN_PERMISSIONS };
  try {
    const raw = window.localStorage.getItem(ROLE_PERMISSIONS_KEY);
    if (!raw) return { ...EMPTY_ADMIN_PERMISSIONS };
    const parsed = JSON.parse(raw) as Partial<RolePermissionMap>;
    return normalizeAdminPermissions(parsed);
  } catch {
    return { ...EMPTY_ADMIN_PERMISSIONS };
  }
}

export function saveAdminPermissions(next: RolePermissionMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROLE_PERMISSIONS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(ROLE_PERMISSIONS_EVENT));
  } catch {}
}

export function useRolePermissions() {
  const auth = useOptionalSession();
  const [adminPermissions, setAdminPermissions] =
    useState<RolePermissionMap>(readAdminPermissions);

  useEffect(() => {
    const sync = () => setAdminPermissions(readAdminPermissions());
    window.addEventListener(ROLE_PERMISSIONS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ROLE_PERMISSIONS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const userId = auth?.user?.id ?? null;

  useEffect(() => {
    if (!auth?.isAuthenticated || !userId) {
      resetPermissionsCache();
      setAdminPermissions({ ...EMPTY_ADMIN_PERMISSIONS });
      return;
    }
    currentPermissionsUserId = userId;
    if (permissionsFetchedForUser === userId) return;

    let active = true;
    let inFlight = permissionsInFlight.get(userId);
    if (!inFlight) {
      const request = apiGet<{ ADMIN?: Partial<RolePermissionMap> }>(
        API_CONFIG.ENDPOINTS.PERMISSIONS,
      )
        .then((matrix) => {
          if (currentPermissionsUserId !== userId) return null;
          if (!matrix?.ADMIN) return null;
          const merged = normalizeAdminPermissions(matrix.ADMIN);
          permissionsFetchedForUser = userId;
          saveAdminPermissions(merged);
          return merged;
        })
        .catch(() => {
          if (currentPermissionsUserId !== userId) return null;
          permissionsFetchedForUser = null;
          try {
            window.localStorage.removeItem(ROLE_PERMISSIONS_KEY);
            window.dispatchEvent(new Event(ROLE_PERMISSIONS_EVENT));
          } catch {}
          return null;
        })
        .finally(() => {
          if (permissionsInFlight.get(userId) === request) {
            permissionsInFlight.delete(userId);
          }
        });
      permissionsInFlight.set(userId, request);
      inFlight = request;
    }

    void inFlight.then((merged) => {
      if (!active) return;
      setAdminPermissions(merged ?? readAdminPermissions());
    });

    return () => {
      active = false;
    };
  }, [auth?.isAuthenticated, userId]);

  const setModulePermission = useCallback(
    async (moduleId: PermissionModuleId, allowed: boolean) => {
      const def = PERMISSION_MODULES.find((m) => m.id === moduleId);
      if (def && !def.adminEditable) return;
      const prev = readAdminPermissions();
      const next: RolePermissionMap = {
        ...prev,
        [moduleId]: allowed,
      };
      setAdminPermissions(next);
      saveAdminPermissions(next);

      if (auth?.isAuthenticated) {
        try {
          await apiPatch(
            `${API_CONFIG.ENDPOINTS.PERMISSIONS}/ADMIN/${moduleId}`,
            {
              allowed,
            },
          );
        } catch (err) {
          setAdminPermissions(prev);
          saveAdminPermissions(prev);
          throw err;
        }
      }
    },
    [auth?.isAuthenticated],
  );

  const applyPreset = useCallback(
    async (presetId: RolePresetId) => {
      const preset = ROLE_PERMISSION_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const prev = readAdminPermissions();
      const next = normalizeAdminPermissions(preset.permissions);
      setAdminPermissions(next);
      saveAdminPermissions(next);

      if (auth?.isAuthenticated) {
        const changed = PERMISSION_MODULES.filter(
          (mod) => mod.adminEditable && prev[mod.id] !== next[mod.id],
        );
        const applied: typeof changed = [];
        try {
          for (const mod of changed) {
            await apiPatch(
              `${API_CONFIG.ENDPOINTS.PERMISSIONS}/ADMIN/${mod.id}`,
              { allowed: next[mod.id] },
            );
            applied.push(mod);
          }
        } catch (err) {
          const rollbackResults = await Promise.allSettled(
            applied.map((mod) =>
              apiPatch(`${API_CONFIG.ENDPOINTS.PERMISSIONS}/ADMIN/${mod.id}`, {
                allowed: prev[mod.id],
              }),
            ),
          );
          const rollbackFailed = rollbackResults.some(
            (result) => result.status === "rejected",
          );
          let syncedFromServer = false;
          try {
            const matrix = await apiGet<{ ADMIN?: Partial<RolePermissionMap> }>(
              API_CONFIG.ENDPOINTS.PERMISSIONS,
            );
            if (matrix?.ADMIN) {
              const serverPermissions = normalizeAdminPermissions(matrix.ADMIN);
              setAdminPermissions(serverPermissions);
              saveAdminPermissions(serverPermissions);
              syncedFromServer = true;
            }
          } catch {}
          if (!syncedFromServer) {
            const fallback = rollbackFailed
              ? { ...EMPTY_ADMIN_PERMISSIONS }
              : prev;
            setAdminPermissions(fallback);
            saveAdminPermissions(fallback);
          }
          throw err;
        }
      }
    },
    [auth?.isAuthenticated],
  );

  const resetPermissions = useCallback(async () => {
    const prev = readAdminPermissions();
    const next = { ...DEFAULT_ADMIN_PERMISSIONS };
    setAdminPermissions(next);
    saveAdminPermissions(next);

    if (auth?.isAuthenticated) {
      try {
        const res = await apiPut<
          { ADMIN?: Partial<RolePermissionMap> } | undefined
        >(`${API_CONFIG.ENDPOINTS.PERMISSIONS}/reset`);
        if (res && typeof res === "object" && res.ADMIN) {
          const synced = normalizeAdminPermissions(res.ADMIN);
          setAdminPermissions(synced);
          saveAdminPermissions(synced);
        }
      } catch (err) {
        setAdminPermissions(prev);
        saveAdminPermissions(prev);
        throw err;
      }
    }
  }, [auth?.isAuthenticated]);

  const canAccess = useCallback(
    (role: UserRole | undefined, moduleId: PermissionModuleId) =>
      hasModulePermission(role, moduleId, adminPermissions),
    [adminPermissions],
  );

  return {
    adminPermissions,
    setModulePermission,
    applyPreset,
    resetPermissions,
    canAccess,
  };
}
