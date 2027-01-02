"use client";

import { useCallback, useEffect, useRef } from "react";
import { API_CONFIG } from "@/shared/config/api.config";

export function usePageTracker(pathname: string) {
  const trackedRef = useRef<string | null>(null);

  const attemptTrack = useCallback(async (currentPath: string) => {
    const analyticsEnabled =
      process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
    const doNotTrack =
      typeof navigator !== "undefined" && navigator.doNotTrack === "1";

    if (!analyticsEnabled || doNotTrack) return;

    if (trackedRef.current === currentPath) return;
    trackedRef.current = currentPath;

    try {
      await fetch(
        `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ANALYTICS}/pageview`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: currentPath }),
          keepalive: true,
        },
      );
    } catch {}
  }, []);

  useEffect(() => {
    void attemptTrack(pathname);
  }, [pathname, attemptTrack]);
}
