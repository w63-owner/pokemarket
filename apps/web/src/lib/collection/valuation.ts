import {
  countsTowardCollectionValue,
  estimatedGain,
  lineValue,
  quoteCollectionUnit,
  type CardCondition,
  type CardmarketVariant,
  type CollectionGroupDto,
  type CollectionItemDto,
  type CollectionQuote,
  type CollectionSource,
  type CollectionStatus,
  type CollectionTotalsDto,
} from "@deckdealr/shared";

import { toCardRef, type CatalogCard } from "./catalog";
import { asNumber, type CollectionItemRow } from "./db";

const CONDITIONS = new Set<CardCondition>([
  "MINT",
  "NEAR_MINT",
  "EXCELLENT",
  "GOOD",
  "LIGHT_PLAYED",
  "PLAYED",
  "POOR",
]);

const SOURCES = new Set<CollectionSource>([
  "search",
  "set",
  "scan",
  "purchase",
  "import",
]);

const STATUSES = new Set<CollectionStatus>([
  "owned",
  "listed",
  "sold",
  "unidentified",
]);

export function asCondition(value: string | null): CardCondition | null {
  return value && CONDITIONS.has(value as CardCondition)
    ? (value as CardCondition)
    : null;
}

export function asVariant(value: string | null | undefined): CardmarketVariant {
  return value === "holo" ? "holo" : "normal";
}

export function asSource(value: string): CollectionSource {
  return SOURCES.has(value as CollectionSource)
    ? (value as CollectionSource)
    : "search";
}

export function asStatus(value: string): CollectionStatus {
  return STATUSES.has(value as CollectionStatus)
    ? (value as CollectionStatus)
    : "owned";
}

export function groupKeyFor(row: CollectionItemRow): string {
  if (!row.card_key) return `unidentified:${row.id}`;
  return `${row.card_key}:${asVariant(row.variant)}`;
}

export function hydrateItem(
  row: CollectionItemRow,
  catalog: Map<string, CatalogCard>,
): CollectionItemDto {
  const variant = asVariant(row.variant);
  const condition = asCondition(row.condition);
  const card = row.card_key ? (catalog.get(row.card_key) ?? null) : null;
  const customValue = asNumber(row.custom_value);
  const quote = quoteCollectionUnit({
    customValue,
    isGraded: row.is_graded,
    condition,
    variant,
    pricing: card?.pricing ?? null,
  });
  const quantity = row.quantity;
  const purchasePrice = asNumber(row.purchase_price);
  const unitValue = quote.unitValue;

  return {
    id: row.id,
    card_key: row.card_key,
    variant,
    condition,
    is_graded: row.is_graded,
    grading_company: row.grading_company,
    grade_note: asNumber(row.grade_note),
    quantity,
    purchase_price: purchasePrice,
    purchase_date: row.purchase_date,
    custom_value: customValue,
    note: row.note,
    source: asSource(row.source),
    status: asStatus(row.status),
    listing_id: row.listing_id,
    transaction_id: row.transaction_id,
    unidentified_label: row.unidentified_label,
    created_at: row.created_at,
    updated_at: row.updated_at,
    card: card ? toCardRef(card) : null,
    quote,
    unit_value: unitValue,
    line_value: lineValue(unitValue, quantity),
    estimated_gain: estimatedGain(unitValue, purchasePrice, quantity),
    trend_30d_percent: null,
  };
}

function groupLineValue(items: CollectionItemDto[]): number | null {
  let total = 0;
  let priced = false;
  for (const item of items) {
    if (!countsTowardCollectionValue(item.status)) continue;
    if (item.line_value == null) continue;
    total += item.line_value;
    priced = true;
  }
  if (!priced) return null;
  return Math.round(total * 100) / 100;
}

export function groupItems(items: CollectionItemDto[]): CollectionGroupDto[] {
  const groups = new Map<string, CollectionItemDto[]>();
  for (const item of items) {
    const key = item.card_key
      ? `${item.card_key}:${item.variant}`
      : `unidentified:${item.id}`;
    const bucket = groups.get(key) ?? [];
    bucket.push(item);
    groups.set(key, bucket);
  }

  return [...groups.entries()].map(([group_key, groupItemsForCard]) => {
    const first = groupItemsForCard[0]!;
    const counting = groupItemsForCard.filter((item) =>
      countsTowardCollectionValue(item.status),
    );
    const quantity = counting.reduce((sum, item) => sum + item.quantity, 0);
    const line_value = groupLineValue(groupItemsForCard);
    const conditions = [
      ...new Set(
        counting
          .map((item) => item.condition)
          .filter((condition): condition is CardCondition => condition != null),
      ),
    ];
    const unidentified = groupItemsForCard.some(
      (item) => item.status === "unidentified",
    );
    const unpriced =
      !unidentified &&
      counting.length > 0 &&
      counting.every((item) => item.unit_value == null);

    return {
      group_key,
      card_key: first.card_key,
      variant: first.variant,
      card: first.card,
      quantity,
      line_value,
      unit_value:
        line_value != null && quantity > 0
          ? Math.round((line_value / quantity) * 100) / 100
          : null,
      trend_30d_percent: first.trend_30d_percent,
      conditions,
      is_graded: counting.some((item) => item.is_graded),
      listed: counting.some((item) => item.status === "listed"),
      unidentified,
      unpriced,
      items: groupItemsForCard,
    };
  });
}

export function computeTotals(
  groups: CollectionGroupDto[],
  extras: {
    quote_date: string | null;
    change_7d_amount: number | null;
    change_7d_percent: number | null;
  },
): CollectionTotalsDto {
  let estimated_value = 0;
  let copy_count = 0;
  let paid_total = 0;
  let paid_copy_count = 0;
  let gain_total = 0;
  let unpriced_count = 0;
  let unidentified_count = 0;
  let most_valuable: CollectionGroupDto | null = null;

  for (const group of groups) {
    for (const item of group.items) {
      if (item.status === "unidentified") {
        unidentified_count += item.quantity;
      }
      if (!countsTowardCollectionValue(item.status)) continue;
      copy_count += item.quantity;
      if (item.line_value == null) {
        unpriced_count += item.quantity;
      } else {
        estimated_value += item.line_value;
      }
      if (item.purchase_price != null) {
        paid_total += item.purchase_price * item.quantity;
        paid_copy_count += item.quantity;
        if (item.estimated_gain != null) gain_total += item.estimated_gain;
      }
    }
    if (
      group.line_value != null &&
      (most_valuable == null ||
        group.line_value > (most_valuable.line_value ?? 0))
    ) {
      most_valuable = group;
    }
  }

  return {
    estimated_value: Math.round(estimated_value * 100) / 100,
    copy_count,
    group_count: groups.filter(
      (group) => group.quantity > 0 || group.unidentified,
    ).length,
    paid_total: paid_copy_count > 0 ? Math.round(paid_total * 100) / 100 : null,
    paid_copy_count,
    estimated_gain:
      paid_copy_count > 0 ? Math.round(gain_total * 100) / 100 : null,
    unpriced_count,
    unidentified_count,
    most_valuable,
    quote_date: extras.quote_date,
    change_7d_amount: extras.change_7d_amount,
    change_7d_percent: extras.change_7d_percent,
  };
}

export function emptyQuote(): CollectionQuote {
  return {
    unitValue: null,
    referenceQuote: null,
    source: "unavailable",
    isFloorValue: false,
    isVolatile: false,
  };
}

export function matchesListFilters(
  group: CollectionGroupDto,
  filters: {
    q?: string;
    set?: string;
    rarity?: string;
    condition?: CardCondition;
    graded?: boolean;
    unidentified?: boolean;
    unpriced?: boolean;
    card_key?: string;
    variant?: CardmarketVariant;
  },
): boolean {
  if (filters.card_key && group.card_key !== filters.card_key) return false;
  if (filters.variant && group.variant !== filters.variant) return false;
  if (filters.unidentified === true && !group.unidentified) return false;
  if (filters.unidentified === false && group.unidentified) return false;
  if (filters.graded === true && !group.is_graded) return false;
  if (filters.graded === false && group.is_graded) return false;
  if (
    filters.unpriced === true &&
    !group.unpriced &&
    group.line_value != null
  ) {
    return false;
  }
  if (
    filters.unpriced === false &&
    (group.unpriced || group.line_value == null)
  ) {
    return false;
  }
  if (
    filters.condition &&
    !group.items.some((item) => item.condition === filters.condition)
  ) {
    return false;
  }
  if (filters.set && group.card?.set_id !== filters.set) return false;
  if (
    filters.rarity &&
    (group.card?.rarity ?? "").toLowerCase() !== filters.rarity.toLowerCase()
  ) {
    return false;
  }
  if (filters.q) {
    const needle = filters.q.toLowerCase();
    const haystack = [
      group.card?.name,
      group.card?.set_name,
      group.card?.local_id,
      group.items[0]?.unidentified_label,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

export function sortGroups(
  groups: CollectionGroupDto[],
  sort: "value" | "change" | "recent" | "name" | "set",
): CollectionGroupDto[] {
  return [...groups].sort((left, right) => {
    if (left.unidentified !== right.unidentified) {
      return left.unidentified ? -1 : 1;
    }
    if (sort === "value") {
      return (right.line_value ?? -1) - (left.line_value ?? -1);
    }
    if (sort === "change") {
      return (
        (right.trend_30d_percent ?? -999) - (left.trend_30d_percent ?? -999)
      );
    }
    if (sort === "recent") {
      const leftDate = left.items.reduce(
        (max, item) => (item.updated_at > max ? item.updated_at : max),
        "",
      );
      const rightDate = right.items.reduce(
        (max, item) => (item.updated_at > max ? item.updated_at : max),
        "",
      );
      return rightDate.localeCompare(leftDate);
    }
    if (sort === "name") {
      return (
        left.card?.name ??
        left.items[0]?.unidentified_label ??
        ""
      ).localeCompare(
        right.card?.name ?? right.items[0]?.unidentified_label ?? "",
        "fr",
      );
    }
    const leftSet = `${left.card?.set_name ?? ""} ${left.card?.local_id ?? ""}`;
    const rightSet = `${right.card?.set_name ?? ""} ${right.card?.local_id ?? ""}`;
    return leftSet.localeCompare(rightSet, "fr");
  });
}
