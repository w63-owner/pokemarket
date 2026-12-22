import { describe, expect, it } from "vitest";
import type { CollectionItemDto } from "@deckdealr/shared";

import { groupItems } from "./valuation";

function item(
  overrides: Partial<CollectionItemDto> & Pick<CollectionItemDto, "id">,
): CollectionItemDto {
  return {
    card_key: "fr-base1-4",
    variant: "normal",
    condition: "NEAR_MINT",
    is_graded: false,
    grading_company: null,
    grade_note: null,
    quantity: 1,
    purchase_price: null,
    purchase_date: null,
    custom_value: null,
    note: null,
    source: "search",
    status: "owned",
    listing_id: null,
    transaction_id: null,
    unidentified_label: null,
    created_at: "2026-12-21T00:00:00.000Z",
    updated_at: "2026-12-21T00:00:00.000Z",
    card: {
      card_key: "fr-base1-4",
      name: "Dracaufeu",
      set_id: "base1",
      set_name: "Set de Base",
      series_name: "Base",
      local_id: "4",
      set_official_count: 102,
      rarity: "Rare",
      language: "fr",
      image_url: null,
    },
    quote: {
      unitValue: 100,
      referenceQuote: 100,
      source: "trend",
      isFloorValue: false,
      isVolatile: false,
    },
    unit_value: 100,
    line_value: 100,
    estimated_gain: null,
    trend_30d_percent: 2,
    ...overrides,
  };
}

describe("groupItems", () => {
  it("groups copies that share card_key and variant", () => {
    const groups = groupItems([
      item({ id: "a", quantity: 1, line_value: 100 }),
      item({
        id: "b",
        condition: "EXCELLENT",
        quantity: 2,
        unit_value: 85,
        line_value: 170,
      }),
      item({ id: "c", variant: "holo", unit_value: 200, line_value: 200 }),
    ]);

    expect(groups).toHaveLength(2);
    const normal = groups.find((group) => group.variant === "normal");
    expect(normal?.quantity).toBe(3);
    expect(normal?.line_value).toBe(270);
    expect(normal?.conditions).toEqual(["NEAR_MINT", "EXCELLENT"]);
  });
});
