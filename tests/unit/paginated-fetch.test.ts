import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchAllPaginated } from "../../shared/utils/paginated-fetch";

function parsePage(url: RequestInfo | URL): number {
  const parsed = new URL(String(url));
  return Number(parsed.searchParams.get("page") ?? "1");
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test("fetchAllPaginated returns items from a single page without extra requests", async (t) => {
  const requestedPages: number[] = [];
  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    const page = parsePage(url);
    requestedPages.push(page);
    return Response.json({
      success: true,
      data: [{ id: "1" }, { id: "2" }],
      meta: { pagination: { page: 1, limit: 100, total: 2, totalPages: 1 } },
    });
  });

  const items = await fetchAllPaginated<{ id: string }>("/api/v1/items");
  assert.deepEqual(items, [{ id: "1" }, { id: "2" }]);
  assert.deepEqual(requestedPages, [1]);
});

test("fetchAllPaginated fetches pages 2..totalPages in parallel and preserves exact page order", async (t) => {
  const requestedPages: number[] = [];
  const completionOrder: number[] = [];

  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    const page = parsePage(url);
    requestedPages.push(page);

    if (page === 1) {
      return Response.json({
        success: true,
        data: ["p1-a", "p1-b"],
        meta: { pagination: { page: 1, totalPages: 4 } },
      });
    }

    // Complete out of order: page 4 fastest, page 2 slowest
    const waitMs = page === 2 ? 40 : page === 3 ? 20 : 5;
    await delay(waitMs);
    completionOrder.push(page);

    return Response.json({
      success: true,
      data: [`p${page}-a`, `p${page}-b`],
      meta: { pagination: { page, totalPages: 4 } },
    });
  });

  const items = await fetchAllPaginated<string>("/api/v1/items", {
    concurrency: 3,
  });

  assert.deepEqual(items, [
    "p1-a",
    "p1-b",
    "p2-a",
    "p2-b",
    "p3-a",
    "p3-b",
    "p4-a",
    "p4-b",
  ]);
  assert.equal(requestedPages[0], 1);
  assert.deepEqual([...requestedPages].sort(), [1, 2, 3, 4]);
  assert.deepEqual(completionOrder, [4, 3, 2]);
});

test("fetchAllPaginated bounds concurrent in-flight requests", async (t) => {
  let inFlight = 0;
  let maxInFlight = 0;

  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    const page = parsePage(url);
    inFlight += 1;
    if (inFlight > maxInFlight) maxInFlight = inFlight;
    await delay(15);
    inFlight -= 1;

    return Response.json({
      success: true,
      data: [page],
      meta: { pagination: { page, totalPages: 8 } },
    });
  });

  const items = await fetchAllPaginated<number>("/api/v1/items", {
    concurrency: 2,
  });

  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(maxInFlight <= 2, true);
  assert.equal(maxInFlight, 2);
});

test("fetchAllPaginated clamps totalPages to maxPages", async (t) => {
  const requestedPages: number[] = [];
  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    const page = parsePage(url);
    requestedPages.push(page);
    return Response.json({
      success: true,
      data: [page],
      meta: { pagination: { page, totalPages: 25 } },
    });
  });

  const items = await fetchAllPaginated<number>("/api/v1/items", {
    maxPages: 3,
    concurrency: 4,
  });

  assert.deepEqual(items, [1, 2, 3]);
  assert.deepEqual(
    [...requestedPages].sort((a, b) => a - b),
    [1, 2, 3],
  );
});

test("fetchAllPaginated falls back to sequential hasNext pagination when totalPages is omitted", async (t) => {
  const requestedPages: number[] = [];
  let inFlight = 0;
  let maxInFlight = 0;

  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    const page = parsePage(url);
    requestedPages.push(page);
    inFlight += 1;
    if (inFlight > maxInFlight) maxInFlight = inFlight;
    await delay(5);
    inFlight -= 1;

    return Response.json({
      success: true,
      data: [`page-${page}`],
      meta: { pagination: { page, hasNext: page < 3 } },
    });
  });

  const items = await fetchAllPaginated<string>("/api/v1/items", {
    concurrency: 4,
  });

  assert.deepEqual(items, ["page-1", "page-2", "page-3"]);
  assert.deepEqual(requestedPages, [1, 2, 3]);
  assert.equal(maxInFlight, 1);
});

test("fetchAllPaginated applies transformPage and forwards requestOptions", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (url: RequestInfo | URL, init?: RequestInit) => {
      const page = parsePage(url);
      assert.equal(init?.credentials, "omit");
      assert.equal("skipAuthRefresh" in (init ?? {}), false);
      return Response.json({
        success: true,
        data: { items: [`item-${page}`] },
        meta: { pagination: { page, totalPages: 2 } },
      });
    },
  );

  const items = await fetchAllPaginated<string>("/api/v1/items", {
    requestOptions: { credentials: "omit", skipAuthRefresh: true },
    transformPage: (raw) =>
      ((raw as { items?: string[] } | null)?.items ?? []).map((v) =>
        v.toUpperCase(),
      ),
  });

  assert.deepEqual(items, ["ITEM-1", "ITEM-2"]);
});
