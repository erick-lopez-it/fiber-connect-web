import type { MetadataRoute } from "next";
import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";

const PUBLIC_ROUTES = [
  "",
  "/productos",
  "/servicios",
  "/quienes-somos",
  "/contacto",
  "/seguimiento",
  "/privacidad",
  "/terminos",
];

export default function sitemap(): MetadataRoute.Sitemap {
  if (isPanelOnlyMode()) {
    return [];
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://fiberconnect.com.ar"
  ).replace(/\/+$/, "");
  const lastModified = new Date();

  return PUBLIC_ROUTES.map((path, index) => ({
    url: `${baseUrl}${path || "/"}`,
    lastModified,
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : 0.7,
  }));
}
