import { CACHE_DURATION } from "@/shared/config/app.config";

export class TtlLruCache<K, V> {
  private readonly max: number;
  private readonly ttl: number;
  private readonly entries = new Map<K, { value: V; createdAt: number }>();

  constructor(options: { max: number; ttl: number }) {
    this.max = options.max;
    this.ttl = options.ttl;
  }

  get(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (Date.now() - entry.createdAt > this.ttl) {
      this.entries.delete(key);
      return undefined;
    }
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  set(key: K, value: V): this {
    if (this.max <= 0) return this;
    if (this.entries.has(key)) this.entries.delete(key);
    while (this.entries.size >= this.max) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
    this.entries.set(key, { value, createdAt: Date.now() });
    return this;
  }

  getAgeMs(key: K): number {
    const entry = this.entries.get(key);
    if (!entry) return Number.POSITIVE_INFINITY;
    const age = Date.now() - entry.createdAt;
    if (age > this.ttl) {
      this.entries.delete(key);
      return Number.POSITIVE_INFINITY;
    }
    return age;
  }

  has(key: K): boolean {
    return this.getAgeMs(key) !== Number.POSITIVE_INFINITY;
  }

  delete(key: K): boolean {
    return this.entries.delete(key);
  }

  clear(): void {
    this.entries.clear();
  }

  get size(): number {
    return this.entries.size;
  }
}

export const resourceCache = new TtlLruCache<string, unknown[]>({
  max: 50,
  ttl: CACHE_DURATION,
});

export const activeResourceFetches = new Map<string, Promise<unknown[]>>();

type CacheListener = (data: unknown[]) => void;

const cacheListeners = new Map<string, Set<CacheListener>>();

let revision = 0;

export const getResourceCacheRevision = (): number => revision;

export const getCacheAgeMs = (key: string): number =>
  resourceCache.getAgeMs(key);

export const notifyResourceCache = <T>(key: string, data: T[]): void => {
  const listeners = cacheListeners.get(key);
  if (!listeners || listeners.size === 0) return;
  queueMicrotask(() => {
    for (const listener of listeners) {
      listener(data as unknown[]);
    }
  });
};

export const subscribeResourceCache = <T>(
  key: string,
  listener: (data: T[]) => void,
): (() => void) => {
  let set = cacheListeners.get(key);
  if (!set) {
    set = new Set();
    cacheListeners.set(key, set);
  }
  const wrapped = listener as CacheListener;
  set.add(wrapped);
  return () => {
    set?.delete(wrapped);
    if (set && set.size === 0) {
      cacheListeners.delete(key);
    }
  };
};

export const clearResourceCache = (): void => {
  revision++;
  resourceCache.clear();
  activeResourceFetches.clear();
};
