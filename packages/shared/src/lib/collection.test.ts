import { describe, expect, it } from "vitest";
import {
  estimatedGain,
  quoteCollectionUnit,
  trendVsAverage30Percent,
} from "./collection";

const pricing = {
  cardmarket: {
    unit: "EUR",
    trend: 100,
    avg: 90,
    avg30: 70,
    "trend-holo": 200,
    "avg-holo": 180,
    "avg30-holo": 190,
  },
};

describe("quoteCollectionUnit", () => {
  it("uses custom value without applying condition", () => {
    const quote = quoteCollectionUnit({
      customValue: 42,
      isGraded: false,
      condition: "POOR",
      variant: "normal",
      pricing,
    });
    expect(quote.unitValue).toBe(42);
    expect(quote.source).toBe("custom");
  });

  it("applies the Near Mint based condition table", () => {
    const quote = quoteCollectionUnit({
      customValue: null,
      isGraded: false,
      condition: "EXCELLENT",
      variant: "normal",
      pricing,
    });
    expect(quote.unitValue).toBe(85);
    expect(quote.source).toBe("trend");
    expect(quote.isVolatile).toBe(true);
  });

  it("values graded copies as a Near Mint floor", () => {
    const quote = quoteCollectionUnit({
      customValue: null,
      isGraded: true,
      condition: null,
      variant: "holo",
      pricing,
    });
    expect(quote.unitValue).toBe(200);
    expect(quote.isFloorValue).toBe(true);
  });

  it("returns unavailable when no quote exists", () => {
    const quote = quoteCollectionUnit({
      customValue: null,
      isGraded: false,
      condition: "NEAR_MINT",
      variant: "normal",
      pricing: { cardmarket: { unit: "EUR" } },
    });
    expect(quote.unitValue).toBeNull();
    expect(quote.source).toBe("unavailable");
  });
});

describe("estimatedGain", () => {
  it("is null without a purchase price", () => {
    expect(estimatedGain(100, null, 2)).toBeNull();
  });

  it("uses quantity", () => {
    expect(estimatedGain(100, 40, 2)).toBe(120);
  });
});

describe("trendVsAverage30Percent", () => {
  it("labels the 30-day trend", () => {
    expect(
      trendVsAverage30Percent({
        variant: "normal",
        current: 100,
        trend: 100,
        average: 90,
        average30: 80,
      }),
    ).toBe(25);
  });
});
