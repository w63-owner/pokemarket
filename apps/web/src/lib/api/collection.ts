import type { CollectionItemRow, CollectionDb } from "@/lib/collection/db";
import { loadCatalogCards } from "@/lib/collection/catalog";
import {
  changeFromHistory,
  holdingsFromItems,
  holdingsFromRows,
  loadPriceSnapshots,
  reconstructCollectionHistory,
  snapshotChangePercent,
} from "@/lib/collection/history";
import {
  computeTotals,
  groupItems,
  hydrateItem,
} from "@/lib/collection/valuation";
import type {
  CollectionGroupDto,
  CollectionItemDto,
  CollectionTotalsDto,
} from "@deckdealr/shared";

const LIST_STATUSES = ["owned", "listed", "unidentified", "sold"] as const;

const COLLECTION_PAGE_SIZE = 1000;

export async function loadUserCollectionRows(
  supabase: CollectionDb,
  userId: string,
): Promise<CollectionItemRow[]> {
  const rows: CollectionItemRow[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("collection_items")
      .select("*")
      .eq("user_id", userId)
      .in("status", [...LIST_STATUSES])
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + COLLECTION_PAGE_SIZE - 1);
    if (error) throw error;
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < COLLECTION_PAGE_SIZE) break;
    from += COLLECTION_PAGE_SIZE;
  }

  return rows;
}

export async function hydrateCollection(
  supabase: CollectionDb,
  rows: CollectionItemRow[],
): Promise<{
  items: CollectionItemDto[];
  groups: CollectionGroupDto[];
  totals: CollectionTotalsDto;
  historyPoints: Array<{ date: string; value: number }>;
}> {
  const catalog = await loadCatalogCards(
    supabase,
    rows
      .map((row) => row.card_key)
      .filter((key): key is string => Boolean(key)),
  );
  const items = rows
    .filter((row) => row.status !== "sold")
    .map((row) => hydrateItem(row, catalog));
  const groups = groupItems(items);
  const snapshots = await loadPriceSnapshots(
    supabase,
    rows
      .map((row) => row.card_key)
      .filter((key): key is string => Boolean(key)),
  );
  applySnapshotTrends(items, groups, snapshots);
  const reconstructed = reconstructCollectionHistory(
    holdingsFromRows(rows),
    snapshots,
    "all",
  );
  const totalsWithoutChange = computeTotals(groups, {
    quote_date: reconstructed.quote_date,
    change_7d_amount: null,
    change_7d_percent: null,
  });
  const change = changeFromHistory(
    totalsWithoutChange.estimated_value,
    reconstructed.points,
  );
  const totals = computeTotals(groups, {
    quote_date: reconstructed.quote_date,
    change_7d_amount: change.amount,
    change_7d_percent: change.percent,
  });

  return {
    items,
    groups,
    totals,
    historyPoints: reconstructed.points,
  };
}

export async function loadHydratedItem(
  supabase: CollectionDb,
  userId: string,
  itemId: string,
): Promise<CollectionItemDto | null> {
  const { data, error } = await supabase
    .from("collection_items")
    .select("*")
    .eq("user_id", userId)
    .eq("id", itemId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const catalog = await loadCatalogCards(
    supabase,
    data.card_key ? [data.card_key] : [],
  );
  const item = hydrateItem(data, catalog);
  const snapshots = await loadPriceSnapshots(
    supabase,
    data.card_key ? [data.card_key] : [],
  );
  item.trend_30d_percent = snapshotChangePercent(
    holdingsFromItems([item]),
    snapshots,
    item.line_value,
    30,
  );
  return item;
}

function applySnapshotTrends(
  items: CollectionItemDto[],
  groups: CollectionGroupDto[],
  snapshots: Awaited<ReturnType<typeof loadPriceSnapshots>>,
) {
  const now = new Date();
  for (const item of items) {
    item.trend_30d_percent = snapshotChangePercent(
      holdingsFromItems([item]),
      snapshots,
      item.line_value,
      30,
      now,
    );
  }
  for (const group of groups) {
    group.trend_30d_percent = snapshotChangePercent(
      holdingsFromItems(group.items),
      snapshots,
      group.line_value,
      30,
      now,
    );
  }
}
