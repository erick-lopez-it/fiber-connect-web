"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  DashboardLowStockProduct,
  DashboardSummaryResponse,
} from "@/features/dashboard/dashboard.types";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { API_CONFIG } from "@/shared/config/api.config";
import { LOW_STOCK_THRESHOLD } from "@/shared/config/app.config";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import {
  apiClient,
  apiClientWithMeta,
  type PaginationMeta,
} from "@/shared/utils/api-client";
import {
  activeResourceFetches,
  getCacheAgeMs,
  getResourceCacheRevision,
  resourceCache,
  subscribeResourceCache,
} from "@/shared/utils/resource-cache";
import { subscribeVisibilityRefresh } from "@/shared/utils/visibility-refresh";

const VISIBILITY_REFRESH_MIN_AGE_MS = 30_000;
const DASHBOARD_SUMMARY_MAX_AGE_MS = 15_000;
const CACHE_REFETCH_COOLDOWN_MS = 1_500;
const CACHE_REFETCH_DEBOUNCE_MS = 250;

export interface ShellBadgesValue {
  pendingProductOrders: number;
  pendingServiceOrders: number;
  pendingOrdersTotal: number;
  lowStockCount: number;
  outOfStockCount: number;
  refresh: () => Promise<void>;
}

const ShellBadgesContext = createContext<ShellBadgesValue | null>(null);

function buildUrlWithParams(
  endpoint: string,
  params: Record<string, string>,
): string {
  const [path, existingQuery = ""] = endpoint.split("?", 2);
  const searchParams = new URLSearchParams(existingQuery);
  for (const [key, value] of Object.entries(params)) {
    searchParams.set(key, value);
  }
  return `${path}?${searchParams.toString()}`;
}

export async function fetchDashboardSummaryCached(
  userId: string,
  range: "14d" | "24h",
  options?: { force?: boolean },
): Promise<DashboardSummaryResponse> {
  const endpoint = buildUrlWithParams(API_CONFIG.ENDPOINTS.DASHBOARD, {
    range,
  });
  const cacheKey = `session:${userId}:${endpoint}`;

  if (!options?.force) {
    const cached = resourceCache.get(cacheKey) as
      | [DashboardSummaryResponse]
      | undefined;
    if (
      cached?.[0] &&
      getCacheAgeMs(cacheKey) <= DASHBOARD_SUMMARY_MAX_AGE_MS
    ) {
      return cached[0];
    }

    const existingFetch = activeResourceFetches.get(cacheKey) as
      | Promise<[DashboardSummaryResponse]>
      | undefined;
    if (existingFetch) {
      const [res] = await existingFetch;
      return res;
    }
  }

  const revision = getResourceCacheRevision();
  const fetchPromise = apiClient<DashboardSummaryResponse>(endpoint)
    .then((res): [DashboardSummaryResponse] => {
      if (revision === getResourceCacheRevision()) {
        resourceCache.set(cacheKey, [res]);
      }
      return [res];
    })
    .finally(() => {
      if (activeResourceFetches.get(cacheKey) === fetchPromise) {
        activeResourceFetches.delete(cacheKey);
      }
    });

  activeResourceFetches.set(cacheKey, fetchPromise);
  const [res] = await fetchPromise;
  return res;
}

export function ShellBadgesProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useSession();
  const { canAccess } = useRolePermissions();
  const { company } = useCompanySettings();

  const userId = user?.id ?? "";
  const canAccessOrders = canAccess(user?.role, "orders");
  const canAccessProducts = canAccess(user?.role, "products");
  const canAccessDashboard = canAccess(user?.role, "dashboard");
  const shouldFetchStock = canAccessProducts && canAccessDashboard;
  const threshold = company.lowStockThreshold || LOW_STOCK_THRESHOLD;

  const [pendingProductOrders, setPendingProductOrders] = useState(0);
  const [pendingServiceOrders, setPendingServiceOrders] = useState(0);
  const [lowStockList, setLowStockList] = useState<DashboardLowStockProduct[]>(
    [],
  );

  const isMountedRef = useRef(true);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const lastFetchStartedAtRef = useRef(0);
  const lastFetchedAtRef = useRef(0);
  const cacheRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (cacheRefreshTimerRef.current) {
        clearTimeout(cacheRefreshTimerRef.current);
        cacheRefreshTimerRef.current = null;
      }
    };
  }, []);

  const refresh = useCallback(
    async (options?: { force?: boolean }): Promise<void> => {
      if (isLoading || !isAuthenticated) return;
      if (!canAccessOrders && !shouldFetchStock) {
        if (isMountedRef.current) {
          setPendingProductOrders(0);
          setPendingServiceOrders(0);
          setLowStockList([]);
        }
        return;
      }

      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      lastFetchStartedAtRef.current = Date.now();
      const force = options?.force ?? false;

      const task = (async () => {
        try {
          const productOrdersPromise = canAccessOrders
            ? apiClientWithMeta<unknown, { pagination?: PaginationMeta }>(
                buildUrlWithParams(API_CONFIG.ENDPOINTS.ORDERS, {
                  type: "PRODUCT",
                  status: "PENDING",
                  limit: "1",
                }),
              )
            : null;

          const serviceOrdersPromise = canAccessOrders
            ? apiClientWithMeta<unknown, { pagination?: PaginationMeta }>(
                buildUrlWithParams(API_CONFIG.ENDPOINTS.ORDERS, {
                  type: "SERVICE",
                  status: "PENDING",
                  limit: "1",
                }),
              )
            : null;

          const dashboardPromise = shouldFetchStock
            ? fetchDashboardSummaryCached(userId, "14d", { force })
            : null;

          const [productRes, serviceRes, dashboardRes] =
            await Promise.allSettled([
              productOrdersPromise,
              serviceOrdersPromise,
              dashboardPromise,
            ]);

          if (!isMountedRef.current) return;

          if (!canAccessOrders) {
            setPendingProductOrders(0);
            setPendingServiceOrders(0);
          } else {
            if (productRes.status === "fulfilled" && productRes.value) {
              setPendingProductOrders(
                productRes.value.meta?.pagination?.total ?? 0,
              );
            }
            if (serviceRes.status === "fulfilled" && serviceRes.value) {
              setPendingServiceOrders(
                serviceRes.value.meta?.pagination?.total ?? 0,
              );
            }
          }

          if (!shouldFetchStock) {
            setLowStockList([]);
          } else if (
            dashboardRes.status === "fulfilled" &&
            dashboardRes.value
          ) {
            setLowStockList(
              dashboardRes.value.attentionItems?.lowStockList ?? [],
            );
          }

          lastFetchedAtRef.current = Date.now();
        } finally {
          inFlightRef.current = null;
        }
      })();

      inFlightRef.current = task;
      return task;
    },
    [isLoading, isAuthenticated, userId, canAccessOrders, shouldFetchStock],
  );

  const forceRefresh = useCallback(() => refresh({ force: true }), [refresh]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    return subscribeVisibilityRefresh(() => {
      if (
        Date.now() - lastFetchedAtRef.current >
        VISIBILITY_REFRESH_MIN_AGE_MS
      ) {
        void refresh({ force: true });
      }
    });
  }, [isLoading, isAuthenticated, refresh]);

  useEffect(() => {
    if (isLoading || !isAuthenticated || !userId) return;

    const unsubscribers: Array<() => void> = [];
    const handleCacheChange = () => {
      if (inFlightRef.current) return;
      const now = Date.now();
      if (
        now - lastFetchStartedAtRef.current < CACHE_REFETCH_COOLDOWN_MS ||
        now - lastFetchedAtRef.current < CACHE_REFETCH_COOLDOWN_MS
      ) {
        return;
      }
      if (cacheRefreshTimerRef.current) {
        clearTimeout(cacheRefreshTimerRef.current);
      }
      cacheRefreshTimerRef.current = setTimeout(() => {
        cacheRefreshTimerRef.current = null;
        void refresh({ force: true });
      }, CACHE_REFETCH_DEBOUNCE_MS);
    };

    if (canAccessOrders) {
      unsubscribers.push(
        subscribeResourceCache(
          `session:${userId}:${API_CONFIG.ENDPOINTS.ORDERS}?type=PRODUCT&limit=100`,
          handleCacheChange,
        ),
      );
      unsubscribers.push(
        subscribeResourceCache(
          `session:${userId}:${API_CONFIG.ENDPOINTS.ORDERS}?type=SERVICE&limit=100`,
          handleCacheChange,
        ),
      );
    }

    if (shouldFetchStock) {
      unsubscribers.push(
        subscribeResourceCache(
          `session:${userId}:${API_CONFIG.ENDPOINTS.PRODUCTS}?limit=100`,
          handleCacheChange,
        ),
      );
    }

    return () => {
      if (cacheRefreshTimerRef.current) {
        clearTimeout(cacheRefreshTimerRef.current);
        cacheRefreshTimerRef.current = null;
      }
      for (const unsubscribe of unsubscribers) {
        unsubscribe();
      }
    };
  }, [
    isLoading,
    isAuthenticated,
    userId,
    canAccessOrders,
    shouldFetchStock,
    refresh,
  ]);

  const { lowStockCount, outOfStockCount } = useMemo(() => {
    if (!shouldFetchStock) {
      return { lowStockCount: 0, outOfStockCount: 0 };
    }
    let low = 0;
    let out = 0;
    for (const item of lowStockList) {
      if (item.stock === 0) {
        out++;
      } else if (item.stock > 0 && item.stock <= threshold) {
        low++;
      }
    }
    return { lowStockCount: low, outOfStockCount: out };
  }, [shouldFetchStock, lowStockList, threshold]);

  const value = useMemo<ShellBadgesValue>(
    () => ({
      pendingProductOrders,
      pendingServiceOrders,
      pendingOrdersTotal: pendingProductOrders + pendingServiceOrders,
      lowStockCount,
      outOfStockCount,
      refresh: forceRefresh,
    }),
    [
      pendingProductOrders,
      pendingServiceOrders,
      lowStockCount,
      outOfStockCount,
      forceRefresh,
    ],
  );

  return (
    <ShellBadgesContext.Provider value={value}>
      {children}
    </ShellBadgesContext.Provider>
  );
}

export function useShellBadges(): ShellBadgesValue {
  const ctx = useContext(ShellBadgesContext);
  if (!ctx) {
    throw new Error("useShellBadges must be used within a ShellBadgesProvider");
  }
  return ctx;
}
