import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

let authenticated = true;

vi.mock("@/lib/auth/api", () => ({
  getRequestUserClient: async () =>
    authenticated
      ? { user: { id: "user-1" }, supabase: {} }
      : { user: null, supabase: null },
}));

vi.mock("@/lib/api/collection", () => ({
  loadUserCollectionRows: vi.fn(async () => []),
  hydrateCollection: vi.fn(async () => ({
    items: [],
    groups: [],
    totals: {
      estimated_value: 0,
      copy_count: 0,
      group_count: 0,
      paid_total: null,
      paid_copy_count: 0,
      estimated_gain: null,
      unpriced_count: 0,
      unidentified_count: 0,
      most_valuable: null,
      quote_date: null,
      change_7d_amount: null,
      change_7d_percent: null,
    },
    historyPoints: [],
  })),
}));

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

import { GET, POST } from "./route";

beforeEach(() => {
  authenticated = true;
});

describe("GET /api/collection", () => {
  it("requires authentication", async () => {
    authenticated = false;
    const response = await GET(
      new NextRequest("https://thedeckdealr.test/api/collection"),
    );
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "Non authentifié",
    });
  });

  it("returns grouped totals computed on the server", async () => {
    const response = await GET(
      new NextRequest("https://thedeckdealr.test/api/collection"),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      groups: [],
      next_cursor: null,
      totals: { estimated_value: 0, copy_count: 0 },
    });
  });
});

describe("POST /api/collection", () => {
  it("requires authentication", async () => {
    authenticated = false;
    const response = await POST(
      new NextRequest("https://thedeckdealr.test/api/collection", {
        method: "POST",
        body: JSON.stringify({ card_key: "fr-base1-4" }),
      }),
    );
    expect(response.status).toBe(401);
  });
});
