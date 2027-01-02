import type { NextConfig } from "next";
import { isPanelOnlyMode } from "./shared/config/panel-mode.config";
import { contentSecurityPolicy } from "./shared/config/security-headers.config";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const storagePublicUrl = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL?.trim();
const rawDevApiProxyTarget = process.env.DEV_API_PROXY_TARGET?.trim();
const isDevelopment = process.env.NODE_ENV === "development";
const isProduction = process.env.NODE_ENV === "production";
const secureSite = siteUrl.startsWith("https://");
const panelOnlyMode = isPanelOnlyMode();

function resolveDevProxyOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password) return null;
    const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(
      parsed.hostname,
    );
    if (
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" && isLoopback)
    ) {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
}

const devApiProxyTarget = isDevelopment
  ? resolveDevProxyOrigin(rawDevApiProxyTarget)
  : null;

function remotePatternFromUrl(value: string | undefined, pathname = "/**") {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
      return null;
    return {
      protocol: parsed.protocol.replace(":", "") as "http" | "https",
      hostname: parsed.hostname,
      ...(parsed.port ? { port: parsed.port } : {}),
      pathname,
    };
  } catch {
    return null;
  }
}

const remotePatterns = [
  remotePatternFromUrl(apiUrl, "/**"),
  remotePatternFromUrl(storagePublicUrl, "/**"),
  remotePatternFromUrl(devApiProxyTarget ?? undefined, "/**"),
  {
    protocol: "https" as const,
    hostname: "cdn.fiberconnect.com.ar",
    pathname: "/**",
  },
  {
    protocol: "https" as const,
    hostname: "api.fiberconnect.com.ar",
    pathname: "/**",
  },
].filter(
  (pattern, index, list): pattern is NonNullable<typeof pattern> =>
    pattern !== null &&
    list.findIndex(
      (item) =>
        item !== null &&
        item.protocol === pattern.protocol &&
        item.hostname === pattern.hostname &&
        item.port === pattern.port &&
        item.pathname === pattern.pathname,
    ) === index,
);

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy(
      apiUrl,
      isDevelopment,
      secureSite,
      storagePublicUrl,
    ),
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  ...(isProduction || secureSite
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
  ...(panelOnlyMode
    ? [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }]
    : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  output: process.env.DOCKER_STANDALONE === "true" ? "standalone" : undefined,
  experimental: {
    optimizePackageImports: ["react-icons"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (!devApiProxyTarget) return [];
    return [
      {
        source: "/api/v1/:path*",
        destination: `${devApiProxyTarget}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/dashboard/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/login",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/logo.svg",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/logo_dark.svg",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
