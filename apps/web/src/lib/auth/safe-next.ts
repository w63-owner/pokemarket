const SAFE_NEXT_BASE = "https://deckdealr.invalid";

/**
 * Returns a same-origin path for post-auth redirects.
 *
 * `startsWith("/") && !startsWith("//")` is not enough: WHATWG URL parsing
 * treats a backslash as a slash, so `/\evil.example` resolves off-origin.
 */
export function getSafeInternalPath(
  requested: string | null | undefined,
  fallback = "/",
): string {
  if (!requested) return fallback;

  if (
    !requested.startsWith("/") ||
    requested.startsWith("//") ||
    requested.includes("\\") ||
    requested.includes("://")
  ) {
    return fallback;
  }

  try {
    const resolved = new URL(requested, SAFE_NEXT_BASE);
    if (resolved.origin !== SAFE_NEXT_BASE) return fallback;

    const path = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    return path.startsWith("/") ? path : fallback;
  } catch {
    return fallback;
  }
}
