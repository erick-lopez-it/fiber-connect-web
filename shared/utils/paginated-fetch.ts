import {
  apiClientWithMeta,
  type PaginationMeta,
} from "@/shared/utils/api-client";

const API_MAX_PAGE_SIZE = 100;
const DEFAULT_MAX_PAGES = 50;
const DEFAULT_CONCURRENCY = 4;

export interface FetchAllPagesOptions<T = unknown> {
  query?: string;
  limit?: number;
  maxPages?: number;
  concurrency?: number;
  requestOptions?: Omit<RequestInit, "body"> & { skipAuthRefresh?: boolean };
  transformPage?: (raw: unknown) => T[];
}

function buildPageEndpoint(
  endpoint: string,
  page: number,
  limit: number,
  query?: string,
): string {
  const params = new URLSearchParams(query ?? "");
  params.set("page", String(page));
  params.set("limit", String(limit));
  const separator = endpoint.includes("?") ? "&" : "?";
  return `${endpoint}${separator}${params.toString()}`;
}

export async function fetchAllPaginated<T>(
  endpoint: string,
  options: FetchAllPagesOptions<T> = {},
): Promise<T[]> {
  const limit = Math.min(
    Math.max(1, options.limit ?? API_MAX_PAGE_SIZE),
    API_MAX_PAGE_SIZE,
  );
  const maxPages = Math.max(1, options.maxPages ?? DEFAULT_MAX_PAGES);
  const concurrency = Math.max(1, options.concurrency ?? DEFAULT_CONCURRENCY);
  const requestOptions = { method: "GET" as const, ...options.requestOptions };
  const extractPage =
    options.transformPage ??
    ((raw: unknown): T[] => (Array.isArray(raw) ? (raw as T[]) : []));

  const first = await apiClientWithMeta<
    unknown,
    { pagination?: Partial<PaginationMeta> }
  >(buildPageEndpoint(endpoint, 1, limit, options.query), requestOptions);

  const firstItems = extractPage(first.data);
  const pagination = first.meta?.pagination;

  if (
    typeof pagination?.totalPages === "number" &&
    Number.isFinite(pagination.totalPages)
  ) {
    const targetPages = Math.min(
      Math.max(1, Math.floor(pagination.totalPages)),
      maxPages,
    );
    if (targetPages <= 1 || firstItems.length === 0) {
      return firstItems;
    }

    const pageCount = targetPages - 1;
    const pageResults = new Array<T[]>(pageCount);
    let nextOffset = 0;
    let failed = false;

    const workerCount = Math.min(concurrency, pageCount);
    const workers = Array.from({ length: workerCount }, async () => {
      while (!failed && nextOffset < pageCount) {
        const offset = nextOffset++;
        const page = offset + 2;
        try {
          const res = await apiClientWithMeta<
            unknown,
            { pagination?: Partial<PaginationMeta> }
          >(
            buildPageEndpoint(endpoint, page, limit, options.query),
            requestOptions,
          );
          pageResults[offset] = extractPage(res.data);
        } catch (err) {
          failed = true;
          throw err;
        }
      }
    });

    await Promise.all(workers);

    const items = [...firstItems];
    for (const pageItems of pageResults) {
      items.push(...pageItems);
    }
    return items;
  }

  const items = [...firstItems];
  let hasNext = pagination?.hasNext === true && firstItems.length > 0;
  for (let page = 2; hasNext && page <= maxPages; page++) {
    const res = await apiClientWithMeta<
      unknown,
      { pagination?: Partial<PaginationMeta> }
    >(buildPageEndpoint(endpoint, page, limit, options.query), requestOptions);
    const pageItems = extractPage(res.data);
    items.push(...pageItems);
    hasNext = res.meta?.pagination?.hasNext === true && pageItems.length > 0;
  }

  return items;
}
