import {
  type CollectionSetCard,
  type CollectionSetDetailResponse,
  type CollectionSetSummary,
} from "@deckdealr/shared";
import { NextResponse } from "next/server";

import {
  availableVariants,
  loadCatalogCards,
  toCardRef,
} from "@/lib/collection/catalog";
import { chunkIds } from "@/lib/collection/db";
import {
  jsonError,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function officialCount(cardCount: unknown): number | null {
  if (typeof cardCount !== "object" || cardCount === null) return null;
  const official = (cardCount as { official?: unknown }).official;
  return typeof official === "number" && Number.isInteger(official)
    ? official
    : null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ setId: string }> },
) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const { setId } = await params;
  if (!setId || setId.length > 80) {
    return jsonError("Identifiant d'extension invalide.", 400);
  }

  try {
    const { data: set, error: setError } = await auth.supabase
      .from("tcgdex_sets")
      .select("id, name, series_id, logo, card_count")
      .eq("language", "fr")
      .eq("id", setId)
      .maybeSingle();
    if (setError) throw setError;
    if (!set) return jsonError("Extension introuvable.", 404);

    const { data: series } = set.series_id
      ? await auth.supabase
          .from("tcgdex_series")
          .select("name")
          .eq("language", "fr")
          .eq("id", set.series_id)
          .maybeSingle()
      : { data: null };

    const { data: cards, error: cardsError } = await auth.supabase
      .from("tcgdex_cards")
      .select("card_key, local_id")
      .eq("language", "fr")
      .eq("set_id", setId)
      .order("local_id", { ascending: true });
    if (cardsError) throw cardsError;

    const keys = (cards ?? [])
      .map((card) => card.card_key)
      .filter((key): key is string => Boolean(key));
    const catalog = await loadCatalogCards(auth.supabase, keys);

    const owned = new Map<string, { quantity: number; item_ids: string[] }>();
    if (keys.length > 0) {
      for (const chunk of chunkIds(keys)) {
        const { data: ownedRows, error: ownedError } = await auth.supabase
          .from("collection_items")
          .select("id, card_key, quantity, status")
          .eq("user_id", auth.user.id)
          .in("card_key", chunk)
          .in("status", ["owned", "listed"]);
        if (ownedError) throw ownedError;
        for (const row of ownedRows ?? []) {
          if (!row.card_key) continue;
          const current = owned.get(row.card_key) ?? {
            quantity: 0,
            item_ids: [],
          };
          current.quantity += row.quantity;
          current.item_ids.push(row.id);
          owned.set(row.card_key, current);
        }
      }
    }

    const missingKeys = keys.filter(
      (key) => (owned.get(key)?.quantity ?? 0) === 0,
    );
    let missing_for_sale_count = 0;
    if (missingKeys.length > 0) {
      const listed = new Set<string>();
      for (const chunk of chunkIds(missingKeys)) {
        const { data: listings, error: listingsError } = await auth.supabase
          .from("listings")
          .select("card_ref_id")
          .eq("status", "ACTIVE")
          .in("card_ref_id", chunk);
        if (listingsError) throw listingsError;
        for (const listing of listings ?? []) {
          if (listing.card_ref_id) listed.add(listing.card_ref_id);
        }
      }
      missing_for_sale_count = listed.size;
    }

    const setSummary: CollectionSetSummary = {
      id: set.id,
      name: set.name,
      series_id: set.series_id,
      series_name: series?.name ?? null,
      logo: set.logo,
      official_count: officialCount(set.card_count),
      owned_count: [...owned.values()].filter((entry) => entry.quantity > 0)
        .length,
    };

    const checklist: CollectionSetCard[] = [];
    for (const key of keys) {
      const card = catalog.get(key);
      if (!card) continue;
      const possession = owned.get(key);
      checklist.push({
        ...toCardRef(card),
        available_variants: availableVariants(card.variants, card.pricing),
        owned_quantity: possession?.quantity ?? 0,
        item_ids: possession?.item_ids ?? [],
      });
    }

    const response: CollectionSetDetailResponse = {
      set: setSummary,
      cards: checklist,
      missing_for_sale_count,
    };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(error, "Impossible de charger cette extension.");
  }
}
