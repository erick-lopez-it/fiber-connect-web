function parseOrigin(url: string | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy(
  apiOrigin: string,
  development: boolean,
  secureSite: boolean,
  storageOrigin?: string,
): string {
  const origin = new URL(apiOrigin).origin;
  const assetOrigins = Array.from(
    new Set(
      [
        "https://cdn.fiberconnect.com.ar",
        origin,
        parseOrigin(storageOrigin),
      ].filter((value): value is string => Boolean(value)),
    ),
  ).join(" ");

  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${assetOrigins}`,
    "font-src 'self'",
    `media-src 'self' data: blob: ${assetOrigins}`,
    `connect-src 'self' ${origin}${development ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'self'",
    ...(secureSite && !development ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
