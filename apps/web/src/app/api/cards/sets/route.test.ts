import { beforeEach, describe, expect, it, vi } from "vitest";

let authenticated = true;

vi.mock("@/lib/auth/api", () => ({
  getRequestUserClient: async () =>
    authenticated
      ? {
          user: { id: "user-1" },
          supabase: {
            from: () => {
              const builder = {
                select: vi.fn(() => builder),
                eq: vi.fn(() => builder),
                in: vi.fn(() => builder),
                order: vi.fn(async () => ({ data: [], error: null })),
              };
              return builder;
            },
          },
        }
      : { user: null, supabase: null },
}));

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

import { GET } from "./route";

beforeEach(() => {
  authenticated = true;
});

describe("GET /api/cards/sets", () => {
  it("requires authentication", async () => {
    authenticated = false;
    const response = await GET(
      new Request("https://thedeckdealr.test/api/cards/sets"),
    );
    expect(response.status).toBe(401);
  });
});
