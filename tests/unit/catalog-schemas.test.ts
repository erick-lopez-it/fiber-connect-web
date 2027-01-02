import assert from "node:assert/strict";
import { test } from "node:test";
import { productResponseSchema } from "../../features/products/products.schemas";
import { serviceResponseSchema } from "../../features/services/services.schemas";
import { BUSINESS_EMAIL } from "../../shared/config/business.config";
import {
  generateFaqJsonLd,
  generateOrganizationJsonLd,
  generateServicesJsonLd,
} from "../../shared/utils/seo-jsonld";

test("rechaza respuestas incompletas de catálogo", () => {
  assert.equal(
    productResponseSchema.safeParse({ id: "router-1" }).success,
    false,
  );
  assert.equal(
    serviceResponseSchema.safeParse({ id: "servicio-1" }).success,
    false,
  );
});

test("acepta productos con precio 0 y servicios con categoría o tarifa base", () => {
  const product = productResponseSchema.safeParse({
    id: "prod-1",
    sku: "ONT-001",
    category: "Equipos",
    name: "Instalación bonificada",
    description: null,
    price: 0,
    stock: 10,
    isActive: true,
    createdAt: "2026-12-07T12:00:00.000Z",
    updatedAt: "2026-12-07T12:00:00.000Z",
  });
  assert.equal(product.success, true);

  const service = serviceResponseSchema.safeParse({
    id: "srv-1",
    name: "Soporte técnico",
    description: "Visita domiciliaria",
    category: "Soporte",
    basePrice: 15000,
    durationMinutes: 60,
    isActive: true,
    createdAt: "2026-12-07T12:00:00.000Z",
    updatedAt: "2026-12-07T12:00:00.000Z",
  });
  assert.equal(service.success, true);
});

test("JSON-LD de servicios, organización y FAQ reflejan el catálogo real", () => {
  const servicesLd = generateServicesJsonLd(
    "https://fiberconnect.com.ar/servicios",
  );
  assert.equal(servicesLd.numberOfItems, 8);
  const serviceNames: string[] = servicesLd.itemListElement.map(
    (el) => el.item.name,
  );
  assert.ok(serviceNames.includes("Instalación de cámaras"));
  assert.ok(serviceNames.includes("Internet con Starlink"));
  assert.equal(serviceNames.includes("Internet Residencial"), false);
  assert.equal(serviceNames.includes("WiFi Extendido Mesh"), false);

  const orgLd = generateOrganizationJsonLd();
  assert.equal(orgLd["@type"], "LocalBusiness");
  assert.equal(orgLd.email, BUSINESS_EMAIL);

  const faqLd = generateFaqJsonLd();
  assert.equal(faqLd["@type"], "FAQPage");
  assert.equal(faqLd.mainEntity.length, 6);
});
