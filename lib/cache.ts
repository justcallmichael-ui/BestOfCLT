/**
 * A short lived memory cache for public data, so a burst of visitors does not become a burst
 * of database queries. It stores finished values only: a Worker must not await another
 * request's promise. Turned off in tests, which change the data between calls.
 */
const store = new Map<string, { value: unknown; until: number }>();
const MAX_ENTRIES = 300;

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  if (process.env.VITEST) return load();
  const hit = store.get(key);
  if (hit && hit.until > Date.now()) return hit.value as T;
  const value = await load();
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value as string);
  store.set(key, { value, until: Date.now() + ttlMs });
  return value;
}
