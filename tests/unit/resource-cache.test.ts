import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeResourceFetches,
  clearResourceCache,
  getCacheAgeMs,
  getResourceCacheRevision,
  notifyResourceCache,
  resourceCache,
  subscribeResourceCache,
  TtlLruCache,
} from "../../shared/utils/resource-cache";

test("resourceCache almacena, recupera, elimina y mide la antigüedad por clave", () => {
  clearResourceCache();
  const key = "public:/api/v1/products?page=1&limit=100";
  const payload = [{ id: "prod-1" }];

  assert.equal(resourceCache.get(key), undefined);
  assert.equal(getCacheAgeMs(key), Number.POSITIVE_INFINITY);

  resourceCache.set(key, payload);
  notifyResourceCache(key, payload);

  assert.deepEqual(resourceCache.get(key), payload);
  const ageMs = getCacheAgeMs(key);
  assert.equal(ageMs >= 0 && ageMs < 5_000, true);

  resourceCache.delete(key);
  assert.equal(resourceCache.get(key), undefined);
  clearResourceCache();
});

test("clearResourceCache incrementa la revisión y limpia entradas, timestamps y fetches en vuelo", () => {
  clearResourceCache();
  const key = "session:user-1:/api/v1/orders";
  const payload = [{ id: "ord-1" }];
  const revisionBefore = getResourceCacheRevision();

  resourceCache.set(key, payload);
  notifyResourceCache(key, payload);
  activeResourceFetches.set(key, Promise.resolve(payload));

  clearResourceCache();

  assert.equal(getResourceCacheRevision(), revisionBefore + 1);
  assert.equal(resourceCache.get(key), undefined);
  assert.equal(activeResourceFetches.size, 0);
  assert.equal(getCacheAgeMs(key), Number.POSITIVE_INFINITY);
});

test("subscribeResourceCache entrega notificaciones por microtarea y respeta la desuscripción", async () => {
  clearResourceCache();
  const key = "public:/api/v1/services";
  const received: Array<Array<{ id: string }>> = [];

  const unsubscribe = subscribeResourceCache<{ id: string }>(key, (items) => {
    received.push(items);
  });

  notifyResourceCache(key, [{ id: "srv-1" }]);
  await Promise.resolve();
  assert.deepEqual(received, [[{ id: "srv-1" }]]);

  unsubscribe();
  notifyResourceCache(key, [{ id: "srv-2" }]);
  await Promise.resolve();
  assert.equal(received.length, 1);

  clearResourceCache();
});

test("resourceCache respeta el límite máximo LRU de 50 entradas", () => {
  clearResourceCache();
  for (let i = 0; i < 50; i += 1) {
    resourceCache.set(`k-${i}`, [{ id: `${i}` }]);
  }

  assert.deepEqual(resourceCache.get("k-0"), [{ id: "0" }]);
  resourceCache.set("k-50", [{ id: "50" }]);

  assert.deepEqual(resourceCache.get("k-0"), [{ id: "0" }]);
  assert.deepEqual(resourceCache.get("k-50"), [{ id: "50" }]);
  assert.equal(resourceCache.get("k-1"), undefined);

  clearResourceCache();
});

test("TtlLruCache expira entradas vencidas según TTL y actualiza size/has", (t) => {
  let now = 10_000;
  t.mock.method(Date, "now", () => now);

  const cache = new TtlLruCache<string, string>({ max: 2, ttl: 1_000 });
  cache.set("a", "uno");
  cache.set("b", "dos");

  assert.equal(cache.size, 2);
  assert.equal(cache.has("a"), true);
  assert.equal(cache.get("a"), "uno");

  now += 500;
  assert.equal(cache.getAgeMs("a"), 500);
  assert.equal(cache.has("a"), true);

  now += 600;
  assert.equal(cache.get("a"), undefined);
  assert.equal(cache.has("b"), false);
  assert.equal(cache.getAgeMs("b"), Number.POSITIVE_INFINITY);
  assert.equal(cache.size, 0);
});
