import {
  collectionPreferencesSchema,
  type CollectionPreferencesResponse,
} from "@deckdealr/shared";
import { NextResponse } from "next/server";

import type { CollectionDb } from "@/lib/collection/db";
import {
  jsonError,
  limitCollectionMutation,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function loadPreferences(
  supabase: CollectionDb,
  userId: string,
): Promise<CollectionPreferencesResponse> {
  const { data, error } = await supabase
    .from("collection_preferences")
    .select("auto_add_purchases")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return { auto_add_purchases: data?.auto_add_purchases ?? true };
}

export async function GET(request: Request) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  try {
    return NextResponse.json(
      await loadPreferences(auth.supabase, auth.user.id),
    );
  } catch (error) {
    return serverError(error, "Impossible de charger vos réglages.");
  }
}

export async function PATCH(request: Request) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const limited = await limitCollectionMutation(auth.user.id);
  if (limited) return limited;

  const json = await request.json().catch(() => null);
  const parsed = collectionPreferencesSchema.safeParse(json);
  if (!parsed.success) {
    return jsonError("Réglage de collection invalide.", 400);
  }

  try {
    const { error } = await auth.supabase.from("collection_preferences").upsert(
      {
        user_id: auth.user.id,
        auto_add_purchases: parsed.data.auto_add_purchases,
      },
      { onConflict: "user_id" },
    );
    if (error) throw error;
    return NextResponse.json({
      auto_add_purchases: parsed.data.auto_add_purchases,
    } satisfies CollectionPreferencesResponse);
  } catch (error) {
    return serverError(error, "Impossible d'enregistrer vos réglages.");
  }
}
