import { beforeEach, describe, expect, it, vi } from "vitest";

const exchangeCodeForSession = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { exchangeCodeForSession },
  })),
}));

import { GET } from "./route";

describe("GET /auth/callback OAuth redirect", () => {
  beforeEach(() => {
    exchangeCodeForSession.mockReset();
    exchangeCodeForSession.mockResolvedValue({ error: null });
  });

  it("keeps a successful Google login on the same origin", async () => {
    const response = await GET(
      new Request(
        "https://thedeckdealr.test/auth/callback?code=ok&flow=oauth&next=%2Fcheckout",
      ),
    );

    expect(response.status).toBeGreaterThanOrEqual(300);
    expect(response.status).toBeLessThan(400);
    expect(response.headers.get("location")).toBe(
      "https://thedeckdealr.test/checkout",
    );
  });

  it("does not redirect off-origin when next uses a backslash host", async () => {
    const response = await GET(
      new Request(
        "https://thedeckdealr.test/auth/callback?code=ok&flow=oauth&next=%2F%5Cevil.example",
      ),
    );

    expect(response.headers.get("location")).toBe("https://thedeckdealr.test/");
  });
});
