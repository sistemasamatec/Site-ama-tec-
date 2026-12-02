const memoryCache = new Map<string, { data: unknown; updatedAt: number }>();
const STORAGE_PREFIX = 'amatec_swr_v1:';

export function readSwrCache<T>(key: string, maxAgeMs = 1000 * 60 * 60 * 12): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem && now - mem.updatedAt <= maxAgeMs) {
    return mem.data as T;
  }

  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: T; updatedAt: number };
    if (!parsed || typeof parsed.updatedAt !== 'number') return null;
    if (now - parsed.updatedAt > maxAgeMs) return null;
    memoryCache.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeSwrCache<T>(key: string, data: T): void {
  const entry = { data, updatedAt: Date.now() };
  memoryCache.set(key, entry);
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // Storage quota full or restricted mode — keep in-memory cache
  }
}
