"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ZodType } from "zod";
import { apiClient } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { fetchAllPaginated } from "@/shared/utils/paginated-fetch";
import {
  activeResourceFetches,
  getCacheAgeMs,
  getResourceCacheRevision,
  notifyResourceCache,
  resourceCache,
  subscribeResourceCache,
} from "@/shared/utils/resource-cache";
import { validateResponse } from "@/shared/utils/validate-response";
import { subscribeVisibilityRefresh } from "@/shared/utils/visibility-refresh";

export interface UseResourceOptions<T> {
  endpoint: string;
  fetchQuery?: string;
  schema?: ZodType<T>;
  initialData?: T[];
  defaultFetchError?: string;
  defaultCreateError?: string;
  defaultUpdateError?: string;
  defaultDeleteError?: string;
  transformResponse?: (data: unknown) => T[];
  onCreateStrategy?: "optimistic" | "refetch";
  onDeleteStrategy?: "remove" | "deactivate" | "refetch";
  autoFetch?: boolean;
  requiresAuth?: boolean;
  session?: {
    isAuthenticated: boolean;
    isLoading: boolean;
    user: { id: string } | null;
  };
}

export interface UseResourceReturn<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  create: (itemData: Partial<T>) => Promise<T>;
  update: (id: string, itemData: Partial<T>) => Promise<T>;
  delete: (id: string) => Promise<void>;
  updateOptimistically: (updater: (prev: T[]) => T[]) => void;
}

const getCachedData = <T>(key: string): T[] | null => {
  const data = resourceCache.get(key);
  return (data as T[] | undefined) ?? null;
};

const setCacheData = <T>(key: string, data: T[]) => {
  resourceCache.set(key, data);
  notifyResourceCache(key, data);
};

const updateCacheData = <T>(key: string, updater: (prev: T[]) => T[]) => {
  const existing = resourceCache.get(key) as T[] | undefined;
  const next = updater(existing ?? []);
  resourceCache.set(key, next);
  notifyResourceCache(key, next);
};

export function useResource<T extends { id: string }>(
  options: UseResourceOptions<T>,
): UseResourceReturn<T> {
  const {
    endpoint,
    fetchQuery,
    initialData,
    defaultFetchError = "Error al cargar datos",
    defaultCreateError = "Error al crear",
    defaultUpdateError = "Error al actualizar",
    defaultDeleteError = "Error al eliminar",
    transformResponse,
    schema,
    onCreateStrategy = "optimistic",
    onDeleteStrategy = "remove",
    autoFetch = true,
    requiresAuth = false,
    session,
  } = options;

  const getEndpoint = fetchQuery
    ? `${endpoint}${endpoint.includes("?") ? "&" : "?"}${fetchQuery}`
    : endpoint;

  const cacheKey =
    (requiresAuth ? `session:${session?.user?.id ?? ""}` : "public") +
    ":" +
    getEndpoint;
  const [data, setData] = useState<T[]>(initialData ?? []);
  const [loading, setLoading] = useState(
    initialData === undefined && autoFetch,
  );
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const hasFetchedRef = useRef(false);
  const lastCacheKeyRef = useRef(cacheKey);
  const transformResponseRef = useRef(transformResponse);
  transformResponseRef.current = transformResponse;
  const isAuthenticated = session?.isAuthenticated ?? false;
  const authLoading = session?.isLoading ?? false;

  const transformData = useCallback(
    (response: unknown): T[] => {
      const obj = response as Record<string, unknown> | null;
      const customTransform = transformResponseRef.current;
      const items = customTransform
        ? customTransform(response)
        : Array.isArray(response)
          ? response
          : (obj?.data ?? obj?.items);
      if (!Array.isArray(items)) {
        if (schema) throw new Error(defaultFetchError);
        return [];
      }
      return schema
        ? items.map((item) => validateResponse(schema, item))
        : (items as T[]);
    },
    [schema, defaultFetchError],
  );

  const executeFetch = useCallback(async (): Promise<T[]> => {
    const existingFetch = activeResourceFetches.get(cacheKey);
    if (existingFetch) return existingFetch as Promise<T[]>;

    const revision = getResourceCacheRevision();
    const requestOptions = requiresAuth
      ? undefined
      : { credentials: "omit" as const, skipAuthRefresh: true };
    const fetchPromise = (async () => {
      try {
        const [path, initialQuery = ""] = getEndpoint.split("?", 2);
        const allItems = await fetchAllPaginated<T>(path, {
          query: initialQuery,
          limit: 100,
          maxPages: 50,
          requestOptions,
          transformPage: transformData,
        });
        if (revision === getResourceCacheRevision())
          setCacheData(cacheKey, allItems);
        return allItems;
      } finally {
        if (revision === getResourceCacheRevision())
          activeResourceFetches.delete(cacheKey);
      }
    })();

    activeResourceFetches.set(cacheKey, fetchPromise);
    return fetchPromise;
  }, [cacheKey, getEndpoint, requiresAuth, transformData]);

  const fetch = useCallback(
    async (skipCache = false) => {
      if (!isMountedRef.current || (requiresAuth && !isAuthenticated)) return;
      const revision = getResourceCacheRevision();

      if (!skipCache) {
        const cached = getCachedData<T>(cacheKey);
        if (cached) {
          setData(cached);
          setLoading(false);
          setError(null);
          return;
        }
      }

      try {
        setLoading(true);
        setError(null);
        const items = await executeFetch();
        if (!isMountedRef.current) return;
        if (revision === getResourceCacheRevision()) {
          setData(items);
          setLoading(false);
        } else {
          hasFetchedRef.current = false;
          setLoading(false);
        }
      } catch (err) {
        if (isMountedRef.current) {
          if (revision === getResourceCacheRevision()) {
            setError(getErrorMessage(err, defaultFetchError));
            setData([]);
            setLoading(false);
          } else {
            hasFetchedRef.current = false;
            setLoading(false);
          }
        }
        if (revision === getResourceCacheRevision())
          resourceCache.delete(cacheKey);
      }
    },
    [cacheKey, requiresAuth, isAuthenticated, executeFetch, defaultFetchError],
  );

  const create = useCallback(
    async (itemData: Partial<T>): Promise<T> => {
      try {
        const newItem = await apiClient<T>(endpoint, {
          method: "POST",
          body: itemData,
          schema,
        });

        if (onCreateStrategy === "optimistic") {
          setData((prev) => {
            const updated = [newItem, ...prev];
            setCacheData(cacheKey, updated);
            return updated;
          });
        } else {
          await fetch(true);
        }

        setError(null);
        return newItem;
      } catch (err) {
        setError(getErrorMessage(err, defaultCreateError));
        throw err;
      }
    },
    [cacheKey, endpoint, onCreateStrategy, defaultCreateError, fetch, schema],
  );

  const update = useCallback(
    async (id: string, itemData: Partial<T>): Promise<T> => {
      try {
        const updatedItem = await apiClient<T>(
          `${endpoint}/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: itemData,
            schema,
          },
        );

        setData((prev) => {
          const updated = prev.map((item) =>
            item.id === id ? { ...item, ...updatedItem } : item,
          );
          setCacheData(cacheKey, updated);
          return updated;
        });

        setError(null);
        return updatedItem;
      } catch (err) {
        setError(getErrorMessage(err, defaultUpdateError));
        throw err;
      }
    },
    [cacheKey, endpoint, defaultUpdateError, schema],
  );

  const deleteResource = useCallback(
    async (id: string): Promise<void> => {
      try {
        await apiClient(`${endpoint}/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });

        if (onDeleteStrategy === "refetch") {
          await fetch(true);
          return;
        }

        setData((prev) => {
          const updated =
            onDeleteStrategy === "remove"
              ? prev.filter((item) => item.id !== id)
              : prev.map((item) =>
                  item.id === id ? ({ ...item, isActive: false } as T) : item,
                );
          setCacheData(cacheKey, updated);
          return updated;
        });

        setError(null);
      } catch (err) {
        setError(getErrorMessage(err, defaultDeleteError));
        throw err;
      }
    },
    [cacheKey, endpoint, onDeleteStrategy, defaultDeleteError, fetch],
  );

  const updateOptimistically = useCallback(
    (updater: (prev: T[]) => T[]) => {
      setData((prev) => {
        const updated = updater(prev);
        updateCacheData(cacheKey, () => updated);
        return updated;
      });
    },
    [cacheKey],
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (lastCacheKeyRef.current !== cacheKey) {
      lastCacheKeyRef.current = cacheKey;
      hasFetchedRef.current = false;
    }

    if (!autoFetch || (requiresAuth && (authLoading || !isAuthenticated)))
      return;

    if (initialData !== undefined && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      return;
    }

    const cached = getCachedData<T>(cacheKey);
    if (cached) {
      hasFetchedRef.current = true;
      queueMicrotask(() => {
        if (!isMountedRef.current) return;
        setData(cached);
        setLoading(false);
        setError(null);
      });
      return;
    }

    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetch();
    }
  }, [
    autoFetch,
    requiresAuth,
    isAuthenticated,
    authLoading,
    cacheKey,
    fetch,
    initialData,
  ]);

  useEffect(() => {
    const unsubscribe = subscribeResourceCache<T>(cacheKey, (nextData) => {
      if (!isMountedRef.current) return;
      setData(nextData);
      setLoading(false);
      setError(null);
    });
    return unsubscribe;
  }, [cacheKey]);

  useEffect(() => {
    if (!autoFetch) return;
    return subscribeVisibilityRefresh(() => {
      if (requiresAuth && (authLoading || !isAuthenticated)) return;
      if (getCacheAgeMs(cacheKey) > 30_000) {
        void fetch(true);
      }
    });
  }, [autoFetch, requiresAuth, authLoading, isAuthenticated, cacheKey, fetch]);

  return {
    data,
    loading,
    error,
    refetch: () => fetch(true),
    create,
    update,
    delete: deleteResource,
    updateOptimistically,
  };
}
