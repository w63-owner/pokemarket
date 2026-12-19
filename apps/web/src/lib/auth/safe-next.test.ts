import { describe, expect, it } from "vitest";
import { getSafeInternalPath } from "./safe-next";

describe("getSafeInternalPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(getSafeInternalPath("/")).toBe("/");
    expect(getSafeInternalPath("/checkout")).toBe("/checkout");
    expect(getSafeInternalPath("/listing/abc?from=feed")).toBe(
      "/listing/abc?from=feed",
    );
    expect(getSafeInternalPath("/messages#thread")).toBe("/messages#thread");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(getSafeInternalPath("//evil.example")).toBe("/");
    expect(getSafeInternalPath("https://evil.example")).toBe("/");
    expect(getSafeInternalPath("http://evil.example/path")).toBe("/");
  });

  it("rejects backslash paths that the URL parser treats as another origin", () => {
    expect(getSafeInternalPath("/\\evil.example")).toBe("/");
    expect(getSafeInternalPath("/\\/evil.example")).toBe("/");
    expect(getSafeInternalPath("/\\\\evil.example")).toBe("/");
    expect(getSafeInternalPath("/\\evil.example/phish")).toBe("/");
  });

  it("falls back for empty or missing values", () => {
    expect(getSafeInternalPath(null)).toBe("/");
    expect(getSafeInternalPath(undefined)).toBe("/");
    expect(getSafeInternalPath("")).toBe("/");
    expect(getSafeInternalPath("checkout")).toBe("/");
  });
});
