import type { MetadataRoute } from "next";
import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";

export default function robots(): MetadataRoute.Robots {
  if (isPanelOnlyMode()) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://fiberconnect.com.ar"
  ).replace(/\/+$/, "");

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard/", "/login"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
