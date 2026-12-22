import type { CollectionItemRow } from "./db";

type CachedItem = {
  row: CollectionItemRow;
  expiresAt: number;
};

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, CachedItem>();

function key(userId: string, itemId: string) {
  return `${userId}:${itemId}`;
}

function prune(now = Date.now()) {
  for (const [entryKey, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(entryKey);
  }
}

export function rememberDeletedItem(userId: string, row: CollectionItemRow) {
  prune();
  cache.set(key(userId, row.id), { row, expiresAt: Date.now() + TTL_MS });
}

export function takeDeletedItem(
  userId: string,
  itemId: string,
): CollectionItemRow | null {
  prune();
  const entryKey = key(userId, itemId);
  const entry = cache.get(entryKey);
  if (!entry) return null;
  cache.delete(entryKey);
  return entry.row;
}

export function peekDeletedItem(
  userId: string,
  itemId: string,
): CollectionItemRow | null {
  prune();
  return cache.get(key(userId, itemId))?.row ?? null;
}
