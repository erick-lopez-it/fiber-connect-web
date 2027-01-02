import { resolveApiAssetUrl } from "@/shared/config/api.config";
import { WHATSAPP_NUMBER } from "@/shared/config/app.config";
import { BUSINESS_EMAIL } from "@/shared/config/business.config";
import { type MoneyValue, moneyToNumber } from "./money";

export interface SeoProductInput {
  id: string;
  name: string;
  description: string;
  price: MoneyValue;
  stock: number;
  imageUrl?: string | null;
}

export function getSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL || "https://fiberconnect.com.ar"
  ).replace(/\/+$/, "");
}

export interface ProductJsonLdItem {
  "@type": "Product";
  name: string;
  description: string;
  image?: string;
  offers: {
    "@type": "Offer";
    price: number;
    priceCurrency: "ARS";
    availability:
      | "https://schema.org/InStock"
      | "https://schema.org/OutOfStock";
    url: string;
  };
}

export interface ProductsItemListJsonLd {
  "@context": "https://schema.org";
  "@type": "ItemList";
  name: string;
  description: string;
  numberOfItems: number;
  itemListElement: Array<{
    "@type": "ListItem";
    position: number;
    item: ProductJsonLdItem;
  }>;
}

export const PUBLIC_SERVICES_CATALOG = [
  {
    name: "Instalación de cámaras",
    description:
      "Elegimos el modelo y el lugar exacto para que no queden puntos ciegos.",
  },
  {
    name: "Visión nocturna",
    description: "Equipos pensados para dar imagen clara cuando hay poca luz.",
  },
  {
    name: "Respaldo de videos",
    description: "Tus grabaciones se guardan solas y las ves cuando quieras.",
  },
  {
    name: "Internet con Starlink",
    description:
      "Instalamos y configuramos el equipo para que tu casa tenga conexión.",
  },
  {
    name: "Mantenimiento preventivo",
    description:
      "Revisamos tus equipos cada cierto tiempo para evitar fallas antes de que ocurran.",
  },
  {
    name: "Wi-Fi en toda la casa",
    description: "Llevamos la señal hasta el patio y los cuartos más alejados.",
  },
  {
    name: "Monitoreo desde el celular",
    description:
      "Ves tus cámaras en vivo desde cualquier lugar con una aplicación sencilla.",
  },
  {
    name: "Soporte técnico",
    description:
      "Te atendemos cuando algo falla y lo resolvemos de forma rápida.",
  },
] as const;

export const HOME_FAQS_FOR_SEO = [
  {
    question: "¿Qué tipo de cámaras de seguridad instalan?",
    answer:
      "Instalamos cámaras IP de alta definición (Full HD y 4K), tanto para interiores como exteriores. Trabajamos con equipos resistentes a la intemperie, con visión nocturna, detección de movimiento y acceso remoto en tiempo real desde cualquier dispositivo.",
  },
  {
    question: "¿Ofrecen internet satelital en zonas rurales o alejadas?",
    answer:
      "Sí. Somos especialistas en conectividad para zonas rurales y localidades sin fibra óptica. Instalamos soluciones satelitales y de radioenlace que garantizan una conexión estable, ideal para campos, fincas, establecimientos rurales y pequeñas localidades.",
  },
  {
    question: "¿Cuánto tiempo demora una instalación?",
    answer:
      "La mayoría de las instalaciones residenciales o comerciales se completan en un solo día. Para proyectos más grandes como fábricas, hospitales o complejos de múltiples cámaras, coordinamos un cronograma de trabajo que minimiza la interrupción de tu actividad.",
  },
  {
    question: "¿Incluye soporte técnico después de la instalación?",
    answer:
      "Sí. Todos nuestros proyectos incluyen soporte técnico post-instalación. Contamos con un tiempo de respuesta menor a 2 horas y técnicos propios (no tercerizados) disponibles para atender cualquier inconveniente.",
  },
  {
    question: "¿Puedo ver las cámaras desde mi celular?",
    answer:
      "Absolutamente. Configuramos el acceso remoto a tus cámaras a través de aplicaciones móviles para iOS y Android. Podrás monitorear tu propiedad, recibir alertas de movimiento y revisar grabaciones desde cualquier lugar del mundo.",
  },
  {
    question: "¿En qué zonas de Salta operan?",
    answer:
      "Operamos en toda la provincia de Salta, incluyendo la capital, el interior y localidades rurales. También atendemos proyectos en provincias vecinas del norte argentino. Contáctanos para confirmar cobertura en tu área.",
  },
] as const;

export function generateProductsJsonLd(
  products: readonly SeoProductInput[],
  canonicalUrl: string,
): ProductsItemListJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Catálogo de Equipamiento - Fiber Connect",
    description:
      "Equipamiento de conectividad, routers, módems y accesorios de fibra óptica disponibles en Fiber Connect.",
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => {
      const item: ProductJsonLdItem = {
        "@type": "Product",
        name: product.name,
        description: product.description,
        ...(product.imageUrl
          ? { image: resolveApiAssetUrl(product.imageUrl) }
          : {}),
        offers: {
          "@type": "Offer",
          price: moneyToNumber(product.price),
          priceCurrency: "ARS",
          availability:
            product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          url: `${canonicalUrl}#product-${product.id}`,
        },
      };

      return {
        "@type": "ListItem",
        position: index + 1,
        item,
      };
    }),
  };
}

export function generateServicesJsonLd(canonicalUrl: string) {
  const siteOrigin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Servicios de Seguridad y Conectividad - Fiber Connect",
    description:
      "Instalación de cámaras de seguridad, internet satelital Starlink, redes Wi-Fi y soporte técnico.",
    numberOfItems: PUBLIC_SERVICES_CATALOG.length,
    itemListElement: PUBLIC_SERVICES_CATALOG.map((service, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Service",
        name: service.name,
        description: service.description,
        provider: {
          "@type": "Organization",
          name: "Fiber Connect",
          url: siteOrigin,
        },
        url: canonicalUrl,
      },
    })),
  };
}

export function generateOrganizationJsonLd() {
  const siteOrigin = getSiteOrigin();
  const phoneDigits = WHATSAPP_NUMBER.replace(/\D/g, "");
  const telephone = phoneDigits ? `+${phoneDigits}` : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Fiber Connect",
    url: siteOrigin,
    image: `${siteOrigin}/opengraph-image`,
    logo: `${siteOrigin}/logo.svg`,
    email: BUSINESS_EMAIL,
    ...(telephone ? { telephone } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Cafayate",
      addressRegion: "Salta",
      addressCountry: "AR",
    },
    areaServed: "Salta, Argentina",
  };
}

export function generateFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS_FOR_SEO.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
