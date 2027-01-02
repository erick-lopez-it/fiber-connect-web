import "server-only";
import { type ZodType, z } from "zod";
import { API_CONFIG } from "@/shared/config/api.config";
import { validateResponse } from "../utils/validate-response";

function resolveServerApiBaseUrl(): string {
  if (process.env.NODE_ENV === "development") {
    const raw = process.env.DEV_API_PROXY_TARGET?.trim();
    if (raw) {
      try {
        const parsed = new URL(raw);
        if (!parsed.username && !parsed.password) {
          const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(
            parsed.hostname,
          );
          if (
            parsed.protocol === "https:" ||
            (parsed.protocol === "http:" && isLoopback)
          ) {
            return parsed.origin;
          }
        }
      } catch {}
    }
  }
  return API_CONFIG.BASE_URL;
}

const PUBLIC_PAGE_LIMIT = 100;
const PUBLIC_MAX_PAGES = 50;
const PUBLIC_FETCH_CONCURRENCY = 4;

interface PublicPaginationMeta {
  hasNext?: boolean;
  totalPages?: number;
}

function buildPublicPageUrl(
  baseUrl: string,
  endpoint: string,
  page: number,
): string {
  const [path, initialQuery = ""] = endpoint.split("?", 2);
  const params = new URLSearchParams(initialQuery);
  params.set("page", String(page));
  params.set("limit", String(PUBLIC_PAGE_LIMIT));
  return `${baseUrl}${path}?${params.toString()}`;
}

async function fetchPublicPage<T>(
  url: string,
  arraySchema: ZodType<T[]>,
): Promise<{ items: T[]; pagination?: PublicPaginationMeta }> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    credentials: "omit",
  });
  if (!response.ok) throw new Error("El catálogo público no está disponible");

  const contentType = response.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    throw new Error("Respuesta de catálogo inválida");
  }

  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data)) {
    throw new Error("Respuesta de catálogo inválida");
  }
  const items = validateResponse(arraySchema, payload.data);
  const pagination = payload.meta?.pagination as
    | PublicPaginationMeta
    | undefined;
  return { items, pagination };
}

export async function readPublicCollection<T>(
  endpoint: string,
  schema: ZodType<T>,
): Promise<T[]> {
  const baseUrl = resolveServerApiBaseUrl();
  const arraySchema = z.array(schema);
  const first = await fetchPublicPage(
    buildPublicPageUrl(baseUrl, endpoint, 1),
    arraySchema,
  );
  const pagination = first.pagination;

  if (
    typeof pagination?.totalPages === "number" &&
    Number.isFinite(pagination.totalPages)
  ) {
    const targetPages = Math.min(
      Math.max(1, Math.floor(pagination.totalPages)),
      PUBLIC_MAX_PAGES,
    );
    if (targetPages <= 1 || first.items.length === 0) {
      return first.items;
    }

    const pageCount = targetPages - 1;
    const pageResults = new Array<T[]>(pageCount);
    let nextOffset = 0;
    let failed = false;

    const workerCount = Math.min(PUBLIC_FETCH_CONCURRENCY, pageCount);
    const workers = Array.from({ length: workerCount }, async () => {
      while (!failed && nextOffset < pageCount) {
        const offset = nextOffset++;
        const page = offset + 2;
        try {
          const res = await fetchPublicPage(
            buildPublicPageUrl(baseUrl, endpoint, page),
            arraySchema,
          );
          pageResults[offset] = res.items;
        } catch (err) {
          failed = true;
          throw err;
        }
      }
    });

    await Promise.all(workers);

    const items = [...first.items];
    for (const pageItems of pageResults) {
      items.push(...pageItems);
    }
    return items;
  }

  const items = [...first.items];
  let hasNext = pagination?.hasNext === true && first.items.length > 0;
  for (let page = 2; hasNext && page <= PUBLIC_MAX_PAGES; page++) {
    const res = await fetchPublicPage(
      buildPublicPageUrl(baseUrl, endpoint, page),
      arraySchema,
    );
    items.push(...res.items);
    hasNext = res.pagination?.hasNext === true && res.items.length > 0;
  }

  return items;
}
