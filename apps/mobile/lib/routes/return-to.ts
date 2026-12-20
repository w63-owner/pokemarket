import type { Href } from "expo-router";

export type ReturnToParam = string | string[] | undefined;

const DEFAULT_RETURN_TO = "/(tabs)";
const UNSAFE_CHARACTERS = /[\u0000-\u001f\u007f\\]/;

/**
 * Only allows app-internal absolute paths. In particular, protocol-relative
 * URLs and encoded variants of external URLs are rejected.
 */
export function getSafeReturnTo(
  value: ReturnToParam,
  fallback = DEFAULT_RETURN_TO,
): string {
  const candidate = Array.isArray(value) ? undefined : value;

  if (!candidate || !isSafeInternalPath(candidate)) {
    return fallback;
  }

  return candidate;
}

export function loginHref(returnTo: string): Href {
  return {
    pathname: "/(auth)/login",
    params: { returnTo: getSafeReturnTo(returnTo) },
  };
}

export function registerHref(returnTo: string): Href {
  return {
    pathname: "/(auth)/register",
    params: { returnTo: getSafeReturnTo(returnTo) },
  };
}

function isSafeInternalPath(value: string): boolean {
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    UNSAFE_CHARACTERS.test(value)
  ) {
    return false;
  }

  try {
    const decoded = decodeURIComponent(value);
    return (
      decoded.startsWith("/") &&
      !decoded.startsWith("//") &&
      !UNSAFE_CHARACTERS.test(decoded)
    );
  } catch {
    return false;
  }
}
