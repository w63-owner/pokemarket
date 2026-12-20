import { getSafeReturnTo } from "./return-to";

describe("getSafeReturnTo", () => {
  it("keeps internal app destinations", () => {
    expect(getSafeReturnTo("/offers")).toBe("/offers");
    expect(getSafeReturnTo("/inbox/conversation-1?from=push")).toBe(
      "/inbox/conversation-1?from=push",
    );
  });

  it.each([
    "https://example.com",
    "//example.com",
    "%2F%2Fexample.com",
    "/\\example.com",
    "/inbox/%E0%A4%A",
  ])("rejects unsafe destination %s", (returnTo) => {
    expect(getSafeReturnTo(returnTo)).toBe("/(tabs)");
  });

  it("rejects ambiguous repeated query parameters", () => {
    expect(getSafeReturnTo(["/transactions", "https://example.com"])).toBe(
      "/(tabs)",
    );
  });
});
