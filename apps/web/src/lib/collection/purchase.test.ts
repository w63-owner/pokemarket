import { beforeEach, describe, expect, it, vi } from "vitest";

const inserts: Record<string, unknown>[] = [];
let transactionStatus = "COMPLETED";
let existingItem: { id: string } | null = null;
let autoAdd = true;
let listing: Record<string, unknown> | null = {
  id: "listing-1",
  title: "Dracaufeu",
  card_ref_id: "fr-base1-4",
  card_variant: "holo",
  condition: "EXCELLENT",
  is_graded: false,
  grading_company: null,
  grade_note: null,
  display_price: 42,
  reserved_price: 30,
};

function builder(table: string) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    maybeSingle: vi.fn(async () => {
      if (table === "transactions") {
        return {
          data: {
            id: "tx-1",
            buyer_id: "buyer-1",
            listing_id: "listing-1",
            listing_title: "Dracaufeu",
            status: transactionStatus,
          },
          error: null,
        };
      }
      if (table === "collection_items") {
        return { data: existingItem, error: null };
      }
      if (table === "collection_preferences") {
        return { data: { auto_add_purchases: autoAdd }, error: null };
      }
      if (table === "listings") {
        return { data: listing, error: null };
      }
      return { data: null, error: null };
    }),
    insert: vi.fn(async (value: Record<string, unknown>) => {
      inserts.push(value);
      return { error: null };
    }),
  };
  return query;
}

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => builder(table),
  }),
}));

import { autoAddPurchaseToCollection } from "./purchase";

beforeEach(() => {
  inserts.length = 0;
  transactionStatus = "COMPLETED";
  existingItem = null;
  autoAdd = true;
  listing = {
    id: "listing-1",
    title: "Dracaufeu",
    card_ref_id: "fr-base1-4",
    card_variant: "holo",
    condition: "EXCELLENT",
    is_graded: false,
    grading_company: null,
    grade_note: null,
    display_price: 42,
    reserved_price: 30,
  };
});

describe("autoAddPurchaseToCollection", () => {
  it("inserts one identified copy using reserved price", async () => {
    await expect(autoAddPurchaseToCollection("tx-1")).resolves.toEqual({
      added: true,
    });
    expect(inserts[0]).toMatchObject({
      user_id: "buyer-1",
      card_key: "fr-base1-4",
      variant: "holo",
      condition: "EXCELLENT",
      purchase_price: 30,
      source: "purchase",
      status: "owned",
      transaction_id: "tx-1",
    });
  });

  it("is idempotent when the transaction was already added", async () => {
    existingItem = { id: "item-1" };
    await expect(autoAddPurchaseToCollection("tx-1")).resolves.toEqual({
      added: false,
      reason: "already_added",
    });
    expect(inserts).toHaveLength(0);
  });

  it("stores unidentified copies with the listing title", async () => {
    listing = {
      ...listing!,
      card_ref_id: null,
      reserved_price: null,
    };
    await autoAddPurchaseToCollection("tx-1");
    expect(inserts[0]).toMatchObject({
      card_key: null,
      status: "unidentified",
      unidentified_label: "Dracaufeu",
      purchase_price: 42,
    });
  });

  it("respects the buyer preference", async () => {
    autoAdd = false;
    await expect(autoAddPurchaseToCollection("tx-1")).resolves.toEqual({
      added: false,
      reason: "preference_disabled",
    });
  });
});
