import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

export type CollectionDb = SupabaseClient<Database>;

export type CollectionItemRow =
  Database["public"]["Tables"]["collection_items"]["Row"];

export function asNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function chunkIds<T>(items: T[], size = 80): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}
