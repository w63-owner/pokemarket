import { describe, expect, it } from "vitest";

import {
  changeFromHistory,
  reconstructCollectionHistory,
  snapshotChangePercent,
  type HistorySnapshot,
  type HoldingForHistory,
} from "./history";

const holding = (
  overrides: Partial<HoldingForHistory> = {},
): HoldingForHistory => ({
  card_key: "fr-base1-4",
  variant: "normal",
  condition: "NEAR_MINT",
  is_graded: false,
  quantity: 1,
  custom_value: null,
  status: "owned",
  ...overrides,
});

describe("reconstructCollectionHistory", () => {
  it("returns empty when there are no real snapshots", () => {
    const result = reconstructCollectionHistory([holding()], [], "30d");
    expect(result.history_status).toBe("empty");
    expect(result.points).toEqual([]);
  });

  it("returns single when only one real snapshot exists", () => {
    const snapshots: HistorySnapshot[] = [
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-12-20",
        price: 100,
      },
    ];
    const result = reconstructCollectionHistory(
      [holding()],
      snapshots,
      "all",
      new Date("2026-12-21T00:00:00.000Z"),
    );
    expect(result.history_status).toBe("single");
    expect(result.points).toEqual([{ date: "2026-12-20", value: 100 }]);
  });

  it("reprices currently owned copies without inventing a gain from additions", () => {
    const snapshots: HistorySnapshot[] = [
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-12-10",
        price: 80,
      },
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-12-20",
        price: 100,
      },
    ];
    const result = reconstructCollectionHistory(
      [holding({ quantity: 2, condition: "EXCELLENT" })],
      snapshots,
      "all",
    );
    expect(result.history_status).toBe("ready");
    expect(result.points).toEqual([
      { date: "2026-12-10", value: 136 },
      { date: "2026-12-20", value: 170 },
    ]);
  });

  it("keeps custom values constant across dates", () => {
    const snapshots: HistorySnapshot[] = [
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-12-10",
        price: 80,
      },
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-12-20",
        price: 100,
      },
    ];
    const result = reconstructCollectionHistory(
      [holding({ custom_value: 42 })],
      snapshots,
      "all",
    );
    expect(result.points.map((point) => point.value)).toEqual([42, 42]);
  });
});

describe("changeFromHistory", () => {
  it("returns null without two real points", () => {
    expect(
      changeFromHistory(100, [{ date: "2026-12-20", value: 100 }]),
    ).toEqual({ amount: null, percent: null });
  });

  it("uses the last real point on or before 7 days ago", () => {
    expect(
      changeFromHistory(
        120,
        [
          { date: "2026-12-10", value: 100 },
          { date: "2026-12-20", value: 120 },
        ],
        new Date("2026-12-21T00:00:00.000Z"),
      ),
    ).toEqual({ amount: 20, percent: 20 });
  });
});

describe("snapshotChangePercent", () => {
  it("returns 0 when real 30-day snapshots are unchanged", () => {
    const snapshots: HistorySnapshot[] = [
      {
        card_key: "fr-base1-4",
        variant: "holo",
        snapshot_date: "2026-11-22",
        price: 123.63,
      },
      {
        card_key: "fr-base1-4",
        variant: "holo",
        snapshot_date: "2026-12-22",
        price: 123.63,
      },
    ];
    expect(
      snapshotChangePercent(
        [holding({ variant: "holo" })],
        snapshots,
        123.63,
        30,
        new Date("2026-12-22T00:00:00.000Z"),
      ),
    ).toBe(0);
  });

  it("uses the last real snapshot on or before 30 days ago", () => {
    const snapshots: HistorySnapshot[] = [
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-11-20",
        price: 80,
      },
      {
        card_key: "fr-base1-4",
        variant: "normal",
        snapshot_date: "2026-12-22",
        price: 100,
      },
    ];
    expect(
      snapshotChangePercent(
        [holding()],
        snapshots,
        100,
        30,
        new Date("2026-12-22T00:00:00.000Z"),
      ),
    ).toBe(25);
  });

  it("returns null without two real snapshots", () => {
    expect(
      snapshotChangePercent(
        [holding()],
        [
          {
            card_key: "fr-base1-4",
            variant: "normal",
            snapshot_date: "2026-12-22",
            price: 100,
          },
        ],
        100,
        30,
        new Date("2026-12-22T00:00:00.000Z"),
      ),
    ).toBeNull();
  });
});
