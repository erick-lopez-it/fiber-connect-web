"use client";

import { useCallback, useEffect, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type {
  CustomFieldCreatePayload,
  CustomFieldDefinition,
  CustomFieldEntity,
  CustomFieldUpdatePayload,
} from "../custom-fields.types";

const definitionsCache = new Map<string, CustomFieldDefinition[]>();
const inFlightRequests = new Map<string, Promise<CustomFieldDefinition[]>>();

function sortDefinitions(
  items: readonly CustomFieldDefinition[],
): CustomFieldDefinition[] {
  return [...items].sort((a, b) => {
    const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return a.label.localeCompare(b.label, "es");
  });
}

function normalizeDefinitionsResponse(
  raw: unknown,
  entity: CustomFieldEntity,
): CustomFieldDefinition[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? ((
          raw as {
            items?: unknown[];
            definitions?: unknown[];
            fields?: unknown[];
          }
        ).items ??
        (raw as { definitions?: unknown[] }).definitions ??
        (raw as { fields?: unknown[] }).fields ??
        [])
      : [];

  return sortDefinitions(
    (list as CustomFieldDefinition[]).map((item) => ({
      ...item,
      entity: item.entity ?? entity,
      required: Boolean(item.required),
      isPublic: Boolean(item.isPublic),
      sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
    })),
  );
}

export function invalidateCustomFieldsCache(entity?: CustomFieldEntity): void {
  if (!entity) {
    definitionsCache.clear();
    return;
  }
  for (const key of definitionsCache.keys()) {
    if (key.endsWith(`:${entity}`)) {
      definitionsCache.delete(key);
    }
  }
}

export function useCustomFields(
  entity: CustomFieldEntity,
  options?: { enabled?: boolean },
) {
  const session = useOptionalSession();
  const isAuthenticated = Boolean(session?.isAuthenticated);
  const userId = session?.user?.id ?? "anon";
  const enabled = (options?.enabled ?? true) && isAuthenticated;
  const cacheKey = `${userId}:${entity}`;

  const [definitions, setDefinitions] = useState<CustomFieldDefinition[]>(
    () => definitionsCache.get(cacheKey) ?? [],
  );
  const [loading, setLoading] = useState<boolean>(
    () => enabled && !definitionsCache.has(cacheKey),
  );
  const [error, setError] = useState<string | null>(null);

  const loadDefinitions = useCallback(
    async (force = false) => {
      if (!enabled) {
        setLoading(false);
        return;
      }

      if (!force && definitionsCache.has(cacheKey)) {
        setDefinitions(definitionsCache.get(cacheKey) ?? []);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        let promise = force ? undefined : inFlightRequests.get(cacheKey);
        if (!promise) {
          promise = apiGet<unknown>(
            API_CONFIG.ENDPOINTS.CUSTOM_FIELDS_ENTITY(entity),
          )
            .then((res) => {
              const normalized = normalizeDefinitionsResponse(res, entity);
              definitionsCache.set(cacheKey, normalized);
              return normalized;
            })
            .finally(() => {
              inFlightRequests.delete(cacheKey);
            });
          inFlightRequests.set(cacheKey, promise);
        }
        const result = await promise;
        setDefinitions(result);
      } catch (err) {
        setError(
          getErrorMessage(
            err,
            "No se pudieron cargar los campos personalizados",
          ),
        );
      } finally {
        setLoading(false);
      }
    },
    [cacheKey, enabled, entity],
  );

  useEffect(() => {
    void loadDefinitions(false);
  }, [loadDefinitions]);

  const createField = useCallback(
    async (
      payload: CustomFieldCreatePayload,
    ): Promise<CustomFieldDefinition> => {
      const created = await apiPost<CustomFieldDefinition>(
        API_CONFIG.ENDPOINTS.CUSTOM_FIELDS_ENTITY(entity),
        payload,
      );
      setDefinitions((prev) => {
        const next = sortDefinitions([...prev, { ...created, entity }]);
        definitionsCache.set(cacheKey, next);
        return next;
      });
      return created;
    },
    [cacheKey, entity],
  );

  const updateField = useCallback(
    async (
      id: string,
      payload: CustomFieldUpdatePayload,
    ): Promise<CustomFieldDefinition> => {
      const updated = await apiPatch<CustomFieldDefinition>(
        API_CONFIG.ENDPOINTS.CUSTOM_FIELDS_ITEM(entity, id),
        payload,
      );
      setDefinitions((prev) => {
        const next = sortDefinitions(
          prev.map((item) =>
            item.id === id ? { ...item, ...updated, entity } : item,
          ),
        );
        definitionsCache.set(cacheKey, next);
        return next;
      });
      return updated;
    },
    [cacheKey, entity],
  );

  const deleteField = useCallback(
    async (id: string): Promise<void> => {
      await apiDelete(API_CONFIG.ENDPOINTS.CUSTOM_FIELDS_ITEM(entity, id));
      setDefinitions((prev) => {
        const next = prev.filter((item) => item.id !== id);
        definitionsCache.set(cacheKey, next);
        return next;
      });
    },
    [cacheKey, entity],
  );

  const refetch = useCallback(() => loadDefinitions(true), [loadDefinitions]);

  return {
    definitions,
    loading,
    error,
    refetch,
    createField,
    updateField,
    deleteField,
  };
}
