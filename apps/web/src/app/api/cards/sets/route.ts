import type {
  CollectionSetSummary,
  CollectionSetsResponse,
} from "@deckdealr/shared";
import { NextResponse } from "next/server";

import { chunkIds } from "@/lib/collection/db";
import { requireCollectionUser, serverError } from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function officialCount(cardCount: unknown): number | null {
  if (typeof cardCount !== "object" || cardCount === null) return null;
  const official = (cardCount as { official?: unknown }).official;
  return typeof official === "number" && Number.isInteger(official)
    ? official
    : null;
}

export async function GET(request: Request) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  try {
    const [
      { data: series, error: seriesError },
      { data: sets, error: setsError },
    ] = await Promise.all([
      auth.supabase
        .from("tcgdex_series")
        .select("id, name")
        .eq("language", "fr")
        .order("name", { ascending: true }),
      auth.supabase
        .from("tcgdex_sets")
        .select("id, name, series_id, logo, card_count, release_date")
        .eq("language", "fr")
        .order("release_date", { ascending: false }),
    ]);
    if (seriesError) throw seriesError;
    if (setsError) throw setsError;

    const { data: ownedRows, error: ownedError } = await auth.supabase
      .from("collection_items")
      .select("card_key, status")
      .eq("user_id", auth.user.id)
      .in("status", ["owned", "listed"]);
    if (ownedError) throw ownedError;

    const ownedKeys = [
      ...new Set(
        (ownedRows ?? [])
          .map((row) => row.card_key)
          .filter((key): key is string => Boolean(key)),
      ),
    ];

    const ownedBySet = new Map<string, Set<string>>();
    if (ownedKeys.length > 0) {
      for (const chunk of chunkIds(ownedKeys)) {
        const { data: cards, error: cardsError } = await auth.supabase
          .from("tcgdex_cards")
          .select("card_key, set_id")
          .eq("language", "fr")
          .in("card_key", chunk);
        if (cardsError) throw cardsError;
        for (const card of cards ?? []) {
          if (!card.card_key || !card.set_id) continue;
          const bucket = ownedBySet.get(card.set_id) ?? new Set<string>();
          bucket.add(card.card_key);
          ownedBySet.set(card.set_id, bucket);
        }
      }
    }

    const seriesMap = new Map(
      (series ?? []).map((row) => [row.id, row.name] as const),
    );
    const grouped = new Map<string, CollectionSetSummary[]>();

    for (const set of sets ?? []) {
      const summary: CollectionSetSummary = {
        id: set.id,
        name: set.name,
        series_id: set.series_id,
        series_name: set.series_id
          ? (seriesMap.get(set.series_id) ?? null)
          : null,
        logo: set.logo,
        official_count: officialCount(set.card_count),
        owned_count: ownedBySet.get(set.id)?.size ?? 0,
      };
      const seriesId = set.series_id ?? "other";
      const bucket = grouped.get(seriesId) ?? [];
      bucket.push(summary);
      grouped.set(seriesId, bucket);
    }

    const response: CollectionSetsResponse = {
      series: [...grouped.entries()].map(([id, seriesSets]) => ({
        id,
        name: seriesMap.get(id) ?? "Autres",
        sets: seriesSets,
      })),
    };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(error, "Impossible de charger les extensions.");
  }
}
