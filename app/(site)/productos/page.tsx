import type { Metadata } from "next";
import { navigation } from "next/cache";
import { Suspense } from "react";
import ProductsCatalogClient from "@/app/(site)/productos/_components/products-catalog-client";
import type { Product } from "@/features/products/products.types";
import { getPublicProducts } from "@/features/products/server/get-public-products";
import {
  generateProductsJsonLd,
  getSiteOrigin,
} from "@/shared/utils/seo-jsonld";
import { serializeJsonLd } from "@/shared/utils/serialize-json-ld";

export const metadata: Metadata = {
  title: "Catálogo de Equipamiento y Productos",
  description:
    "Equipamiento de conectividad, routers Wi-Fi 6, extensores de señal y módems de fibra óptica en Fiber Connect.",
  alternates: { canonical: "/productos" },
  openGraph: {
    title: "Catálogo de Productos | Fiber Connect",
    description:
      "Equipamiento de alta velocidad para redes de fibra óptica y conectividad.",
    url: "/productos",
    type: "website",
  },
};

async function getInitialProducts(): Promise<Product[] | undefined> {
  try {
    return await getPublicProducts();
  } catch {
    return undefined;
  }
}

async function ProductsCatalog() {
  await navigation();
  const products = await getInitialProducts();
  const initialCategories = products
    ? Array.from(
        new Set(
          products
            .map((product) => product.category?.trim())
            .filter((category): category is string => Boolean(category)),
        ),
      ).sort((a, b) => a.localeCompare(b, "es"))
    : undefined;
  const jsonLd =
    products && products.length > 0
      ? generateProductsJsonLd(products, `${getSiteOrigin()}/productos`)
      : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD serialized with serializeJsonLd escaping HTML breakouts
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      )}
      <ProductsCatalogClient
        initialProducts={products}
        initialCategories={initialCategories}
      />
    </>
  );
}

export default function ProductsPage() {
  return (
    <>
      <header className="pt-28 sm:pt-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-bold text-(--text)">
          Catálogo de productos
        </h1>
        <p className="mt-3 text-(--text-secondary)">
          Explorá el equipamiento disponible y agregá los productos a tu
          carrito.
        </p>
      </header>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Cargando catálogo"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6"
          >
            {["a", "b", "c", "d", "e", "f", "g", "h"].map((key) => (
              <div
                key={key}
                className="rounded-3xl border border-(--border-color) bg-(--background-secondary) p-4 space-y-4 animate-pulse"
              >
                <div className="aspect-square w-full rounded-2xl bg-black/10 dark:bg-white/10" />
                <div className="h-4 w-3/4 rounded bg-black/10 dark:bg-white/10" />
                <div className="h-4 w-1/2 rounded bg-black/10 dark:bg-white/10" />
              </div>
            ))}
          </div>
        }
      >
        <ProductsCatalog />
      </Suspense>
    </>
  );
}
