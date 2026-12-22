import {
  cardSearchParamsSchema,
  quoteCollectionUnit,
  type CollectionSearchHit,
  type CollectionSearchResponse,
} from "@deckdealr/shared";
import { NextResponse, type NextRequest } from "next/server";

import {
  availableVariants,
  loadCatalogCards,
  toCardRef,
} from "@/lib/collection/catalog";
import {
  jsonError,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isDigits(value: string): boolean {
  if (value.length === 0) return false;
  for (const char of value) {
    if (char < "0" || char > "9") return false;
  }
  return true;
}

function parseSearchQuery(query: string): { name: string; localId?: string } {
  const trimmed = query.trim();
  let body = trimmed;
  const slashIndex = trimmed.lastIndexOf("/");
  if (slashIndex > 0) {
    const total = trimmed.slice(slashIndex + 1).trim();
    if (isDigits(total)) {
      body = trimmed.slice(0, slashIndex).trim();
    }
  }

  const lastSpace = body.lastIndexOf(" ");
  if (lastSpace <= 0) return { name: query };

  const localId = body.slice(lastSpace + 1).trim();
  const name = body.slice(0, lastSpace).trim();
  if (isDigits(localId) && name.length >= 2) {
    return { name, localId };
  }
  return { name: query };
}

export async function GET(request: NextRequest) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const validation = cardSearchParamsSchema.safeParse({
    q: request.nextUrl.searchParams.get("q"),
  });
  if (!validation.success) {
    return jsonError(
      "La recherche doit contenir entre 2 et 80 caractères.",
      400,
    );
  }

  try {
    const { name, localId } = parseSearchQuery(validation.data.q);
    const { data, error } = await auth.supabase.rpc("match_tcgdex_cards", {
      p_name: name,
      p_language: "fr",
      ...(localId ? { p_local_id: localId } : {}),
    });
    if (error) throw error;

    const seen = new Set<string>();
    const keys: string[] = [];
    for (const row of data ?? []) {
      if (!row.card_key || seen.has(row.card_key)) continue;
      seen.add(row.card_key);
      keys.push(row.card_key);
    }

    const catalog = await loadCatalogCards(auth.supabase, keys);
    const owned = new Map<string, number>();
    if (keys.length > 0) {
      const { data: ownedRows, error: ownedError } = await auth.supabase
        .from("collection_items")
        .select("card_key, quantity, status")
        .eq("user_id", auth.user.id)
        .in("card_key", keys)
        .in("status", ["owned", "listed"]);
      if (ownedError) throw ownedError;
      for (const row of ownedRows ?? []) {
        if (!row.card_key) continue;
        owned.set(row.card_key, (owned.get(row.card_key) ?? 0) + row.quantity);
      }
    }

    const results: CollectionSearchHit[] = [];
    for (const key of keys) {
      const card = catalog.get(key);
      if (!card) continue;
      const quoteNormal = quoteCollectionUnit({
        customValue: null,
        isGraded: false,
        condition: "NEAR_MINT",
        variant: "normal",
        pricing: card.pricing,
      });
      const quoteHolo = quoteCollectionUnit({
        customValue: null,
        isGraded: false,
        condition: "NEAR_MINT",
        variant: "holo",
        pricing: card.pricing,
      });
      results.push({
        ...toCardRef(card),
        available_variants: availableVariants(card.variants, card.pricing),
        quote_normal: quoteNormal.unitValue,
        quote_holo: quoteHolo.unitValue,
        owned_quantity: owned.get(key) ?? 0,
      });
    }

    const response: CollectionSearchResponse = { results };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(
      error,
      "La recherche de cartes est momentanément indisponible.",
    );
  }
}
