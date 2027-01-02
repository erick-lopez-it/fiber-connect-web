import type { Metadata } from "next";
import { ServicesShowcase } from "@/features/services/components/services-showcase";
import {
  generateServicesJsonLd,
  getSiteOrigin,
} from "@/shared/utils/seo-jsonld";
import { serializeJsonLd } from "@/shared/utils/serialize-json-ld";

export const metadata: Metadata = {
  title: "Servicios de Conectividad y Fibra Óptica",
  description:
    "Servicios profesionales de conectividad, fibra óptica directa al hogar, WiFi extendido mesh y soporte técnico.",
  alternates: { canonical: "/servicios" },
  openGraph: {
    title: "Servicios de Conectividad | Fiber Connect",
    description:
      "Planes de internet simétrico, cobertura Wi-Fi extendida y soporte técnico especializado.",
    url: "/servicios",
    type: "website",
  },
};

export default function ServiciosPage() {
  const jsonLd = generateServicesJsonLd(`${getSiteOrigin()}/servicios`);

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD serialized with serializeJsonLd escaping HTML breakouts
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="pt-25 lg:pt-30 pb-12 bg-(--background) min-h-screen">
        <header className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-(--text)">
            Servicios de conectividad
          </h1>
        </header>
        <ServicesShowcase />
      </div>
    </>
  );
}
