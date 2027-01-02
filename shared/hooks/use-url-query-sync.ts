"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";

export function buildSyncedUrl(
  pathname: string,
  currentSearch: string,
  params: Record<string, string | null | undefined>,
  defaults: Record<string, string> = {},
): string {
  const next = new URLSearchParams(currentSearch);

  for (const [key, rawValue] of Object.entries(params)) {
    const trimmed = rawValue?.trim() ?? "";
    const defaultValue = defaults[key];
    if (!trimmed || (defaultValue !== undefined && trimmed === defaultValue)) {
      next.delete(key);
    } else {
      next.set(key, trimmed);
    }
  }

  const query = next.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function useUrlQuerySync(
  params: Record<string, string | null | undefined>,
  defaults: Record<string, string> = {},
): void {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();

  const serializedParams = useMemo(() => JSON.stringify(params), [params]);
  const serializedDefaults = useMemo(
    () => JSON.stringify(defaults),
    [defaults],
  );
  const prevSerializedParamsRef = useRef(serializedParams);

  useEffect(() => {
    if (prevSerializedParamsRef.current === serializedParams) {
      return;
    }
    prevSerializedParamsRef.current = serializedParams;

    const parsedParams = JSON.parse(serializedParams) as Record<
      string,
      string | null | undefined
    >;
    const parsedDefaults = JSON.parse(serializedDefaults) as Record<
      string,
      string
    >;

    const currentUrl = currentSearch
      ? `${pathname}?${currentSearch}`
      : pathname;
    const nextUrl = buildSyncedUrl(
      pathname,
      currentSearch,
      parsedParams,
      parsedDefaults,
    );

    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [pathname, currentSearch, serializedParams, serializedDefaults, router]);
}
