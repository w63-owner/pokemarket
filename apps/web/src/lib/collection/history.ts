import {
  CONDITION_VALUE_MULTIPLIERS,
  countsTowardCollectionValue,
  type CardCondition,
  type CollectionHistoryStatus,
  type CollectionPeriod,
} from "@deckdealr/shared";

import { asCondition, asVariant } from "./valuation";
import {
  asNumber,
  chunkIds,
  roundMoney,
  type CollectionDb,
  type CollectionItemRow,
} from "./db";

const SOURCE = "CARDMARKET_TCGDEX";
const PERIOD_DAYS: Record<Exclude<CollectionPeriod, "all">, number> = {
  "30d": 30,
  "90d": 90,
  "1y": 365,
};

export type HistorySnapshot = {
  card_key: string;
  variant: string;
  snapshot_date: string;
  price: number;
};

export type HoldingForHistory = {
  card_key: string | null;
  variant: string;
  condition: string | null;
  is_graded: boolean;
  quantity: number;
  custom_value: number | null;
  status: string;
};

function cutoffFor(period: CollectionPeriod, now: Date): string | null {
  if (period === "all") return null;
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - PERIOD_DAYS[period]);
  return cutoff.toISOString().slice(0, 10);
}

export function availableCollectionPeriods(
  dates: string[],
  now: Date,
): CollectionPeriod[] {
  if (dates.length === 0) return [];
  const first = new Date(`${dates[0]}T00:00:00.000Z`);
  const ageDays = Math.floor((now.getTime() - first.getTime()) / 86_400_000);
  const periods: CollectionPeriod[] = ["30d"];
  if (ageDays >= 30) periods.push("90d");
  if (ageDays >= 90) periods.push("1y");
  if (ageDays >= 365) periods.push("all");
  return periods;
}

export function historyStatusFor(pointCount: number): CollectionHistoryStatus {
  if (pointCount <= 0) return "empty";
  if (pointCount === 1) return "single";
  return "ready";
}

function unitFromSnapshot(
  holding: HoldingForHistory,
  snapshotPrice: number | null,
): number | null {
  if (holding.custom_value != null && holding.custom_value >= 0) {
    return roundMoney(holding.custom_value);
  }
  if (snapshotPrice == null || snapshotPrice <= 0) return null;
  const multiplier = holding.is_graded
    ? 1
    : CONDITION_VALUE_MULTIPLIERS[
        (asCondition(holding.condition) ?? "NEAR_MINT") as CardCondition
      ];
  return roundMoney(snapshotPrice * multiplier);
}

export function reconstructCollectionHistory(
  holdings: HoldingForHistory[],
  snapshots: HistorySnapshot[],
  period: CollectionPeriod,
  now = new Date(),
): {
  points: Array<{ date: string; value: number }>;
  quote_date: string | null;
  history_status: CollectionHistoryStatus;
} {
  const active = holdings.filter((holding) =>
    countsTowardCollectionValue(
      holding.status as "owned" | "listed" | "sold" | "unidentified",
    ),
  );

  const series = new Map<string, HistorySnapshot[]>();
  for (const snapshot of snapshots) {
    if (snapshot.price <= 0) continue;
    const key = `${snapshot.card_key}:${asVariant(snapshot.variant)}`;
    const bucket = series.get(key) ?? [];
    bucket.push(snapshot);
    series.set(key, bucket);
  }
  for (const bucket of series.values()) {
    bucket.sort((left, right) =>
      left.snapshot_date.localeCompare(right.snapshot_date),
    );
  }

  const allDates = [
    ...new Set(snapshots.map((snapshot) => snapshot.snapshot_date)),
  ].sort();
  const cutoff = cutoffFor(period, now);
  const dates = allDates.filter((date) => cutoff === null || date >= cutoff);

  const lastPrice = new Map<string, number>();
  const points: Array<{ date: string; value: number }> = [];

  for (const date of dates) {
    for (const [key, bucket] of series) {
      for (const snapshot of bucket) {
        if (snapshot.snapshot_date > date) break;
        lastPrice.set(key, snapshot.price);
      }
    }

    let value = 0;
    let contributed = false;
    for (const holding of active) {
      const snapshotPrice =
        holding.card_key == null
          ? null
          : (lastPrice.get(
              `${holding.card_key}:${asVariant(holding.variant)}`,
            ) ?? null);
      const unit = unitFromSnapshot(holding, snapshotPrice);
      if (unit == null) continue;
      value += unit * holding.quantity;
      contributed = true;
    }
    if (!contributed) continue;
    points.push({ date, value: roundMoney(value) });
  }

  return {
    points,
    quote_date: allDates.at(-1) ?? null,
    history_status: historyStatusFor(points.length),
  };
}

export function changeFromHistory(
  currentValue: number,
  allPoints: Array<{ date: string; value: number }>,
  now = new Date(),
  lookbackDays = 7,
): { amount: number | null; percent: number | null } {
  if (allPoints.length < 2) return { amount: null, percent: null };
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - lookbackDays);
  const cutoffDate = cutoff.toISOString().slice(0, 10);
  const past = [...allPoints]
    .reverse()
    .find((point) => point.date <= cutoffDate);
  if (!past) return { amount: null, percent: null };
  const amount = roundMoney(currentValue - past.value);
  const percent =
    past.value > 0 ? roundMoney((amount / past.value) * 100) : null;
  return { amount, percent };
}

export function snapshotChangePercent(
  holdings: HoldingForHistory[],
  snapshots: HistorySnapshot[],
  currentValue: number | null,
  lookbackDays: number,
  now = new Date(),
): number | null {
  if (currentValue == null) return null;
  const reconstructed = reconstructCollectionHistory(
    holdings,
    snapshots,
    "all",
    now,
  );
  if (reconstructed.history_status !== "ready") return null;
  return changeFromHistory(
    currentValue,
    reconstructed.points,
    now,
    lookbackDays,
  ).percent;
}

export function holdingsFromItems(
  items: Array<{
    card_key: string | null;
    variant: string;
    condition: string | null;
    is_graded: boolean;
    quantity: number;
    custom_value: number | null;
    status: string;
  }>,
): HoldingForHistory[] {
  return items.map((item) => ({
    card_key: item.card_key,
    variant: item.variant,
    condition: item.condition,
    is_graded: item.is_graded,
    quantity: item.quantity,
    custom_value: item.custom_value,
    status: item.status,
  }));
}

export async function loadPriceSnapshots(
  supabase: CollectionDb,
  cardKeys: string[],
): Promise<HistorySnapshot[]> {
  const unique = [...new Set(cardKeys.filter(Boolean))];
  const snapshots: HistorySnapshot[] = [];
  if (unique.length === 0) return snapshots;

  const pageSize = 1000;
  for (const chunk of chunkIds(unique, 40)) {
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from("card_price_history")
        .select("card_key, variant, snapshot_date, price")
        .in("card_key", chunk)
        .eq("source", SOURCE)
        .eq("language", "fr")
        .eq("is_graded", false)
        .order("snapshot_date", { ascending: true })
        .order("card_key", { ascending: true })
        .order("variant", { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) throw error;
      const batch = data ?? [];
      for (const row of batch) {
        const price = asNumber(row.price);
        if (price == null) continue;
        snapshots.push({
          card_key: row.card_key,
          variant: row.variant,
          snapshot_date: row.snapshot_date,
          price,
        });
      }
      if (batch.length < pageSize) break;
      from += pageSize;
    }
  }

  return snapshots;
}

export function holdingsFromRows(
  rows: CollectionItemRow[],
): HoldingForHistory[] {
  return rows.map((row) => ({
    card_key: row.card_key,
    variant: row.variant,
    condition: row.condition,
    is_graded: row.is_graded,
    quantity: row.quantity,
    custom_value: asNumber(row.custom_value),
    status: row.status,
  }));
}
