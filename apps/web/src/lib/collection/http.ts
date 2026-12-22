import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";

import { getRequestUserClient } from "@/lib/auth/api";
import { applyRateLimit, collectionMutationRateLimit } from "@/lib/rate-limit";

import type { CollectionDb } from "./db";

export const UNAUTHENTICATED = "Non authentifié";

export async function requireCollectionUser(
  request: Request,
): Promise<
  | { ok: true; user: { id: string; email?: string }; supabase: CollectionDb }
  | { ok: false; response: NextResponse }
> {
  const { user, supabase } = await getRequestUserClient(request);
  if (!user || !supabase) {
    return {
      ok: false,
      response: NextResponse.json({ error: UNAUTHENTICATED }, { status: 401 }),
    };
  }
  return { ok: true, user, supabase: supabase as CollectionDb };
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function serverError(error: unknown, fallback: string) {
  Sentry.captureException(error);
  console.error("[collection]", error);
  return jsonError(fallback, 500);
}

export async function limitCollectionMutation(userId: string) {
  const limited = await applyRateLimit(collectionMutationRateLimit, userId);
  if (!limited) return null;
  return new NextResponse(limited.body, {
    status: limited.status,
    headers: limited.headers,
  });
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
