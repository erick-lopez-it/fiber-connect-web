"use client";

import { useCallback, useEffect, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { ApiError, apiGet } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { AnalyticsPeriod, AnalyticsStats } from "../analytics.types";

const EMPTY_STATS: AnalyticsStats = {
  totalViews: 0,
  todayViews: 0,
  deviceDistribution: [],
  browserDistribution: [],
  countryDistribution: [],
  viewsPerDay: [],
  topPages: [],
};

const PERIOD_TO_DAYS: Record<AnalyticsPeriod, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "1y": 365,
};

interface BackendAnalyticsStats {
  totalViews: number;
  topPaths: Array<{ path: string; views: number }>;
  byDevice: Array<{ device: string; views: number }>;
  byBrowser: Array<{ browser: string; views: number }>;
  byCountry: Array<{ country: string; views: number }>;
  dailySeries: Array<{ day: string; views: number }>;
}

function mapBackendStats(raw: BackendAnalyticsStats): AnalyticsStats {
  const total = Math.max(0, raw.totalViews || 0);
  const pct = (count: number) =>
    total > 0 ? Math.round((count / total) * 1000) / 10 : 0;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayEntry = raw.dailySeries.find(
    (d) => d.day.slice(0, 10) === todayKey,
  );

  return {
    totalViews: total,
    todayViews: todayEntry?.views ?? 0,
    deviceDistribution: raw.byDevice.map((d) => ({
      device: d.device,
      count: d.views,
      percentage: pct(d.views),
    })),
    browserDistribution: raw.byBrowser.map((b) => ({
      browser: b.browser,
      count: b.views,
      percentage: pct(b.views),
    })),
    countryDistribution: raw.byCountry.map((c) => ({
      country: c.country,
      count: c.views,
      percentage: pct(c.views),
    })),
    viewsPerDay: raw.dailySeries.map((d) => ({
      date: d.day.slice(0, 10),
      count: d.views,
    })),
    topPages: raw.topPaths.map((p) => ({
      path: p.path,
      count: p.views,
    })),
  };
}

interface UseAnalyticsReturn {
  stats: AnalyticsStats;
  period: AnalyticsPeriod;
  setPeriod: (p: AnalyticsPeriod) => void;
  isLoading: boolean;
  error: string | null;
  isNetworkError: boolean;
  retry: () => void;
}

export function useAnalytics(): UseAnalyticsReturn {
  const [stats, setStats] = useState<AnalyticsStats>(EMPTY_STATS);
  const [period, setPeriod] = useState<AnalyticsPeriod>("30d");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const changePeriod = useCallback((nextPeriod: AnalyticsPeriod) => {
    setIsLoading(true);
    setError(null);
    setIsNetworkError(false);
    setPeriod(nextPeriod);
  }, []);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setIsNetworkError(false);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const days = PERIOD_TO_DAYS[period] ?? 30;
    const _tick = reloadTick;

    apiGet<BackendAnalyticsStats>(
      `${API_CONFIG.ENDPOINTS.ANALYTICS}/stats?days=${days}`,
    )
      .then((data) => {
        if (active) setStats(mapBackendStats(data));
      })
      .catch((err: unknown) => {
        if (!active) return;
        const network =
          err instanceof ApiError &&
          (err.statusCode === 0 || Boolean(err.details?.networkError));
        setIsNetworkError(network);
        setError(getErrorMessage(err, "No pudimos cargar las analíticas"));
        setStats(EMPTY_STATS);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [period, reloadTick]);

  return {
    stats,
    period,
    setPeriod: changePeriod,
    isLoading,
    error,
    isNetworkError,
    retry,
  };
}
