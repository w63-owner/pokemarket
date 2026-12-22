import {
  buildTcgdexCardImageUrl,
  parseTcgdexCardmarketPricing,
  type CardmarketVariant,
  type CollectionCardRef,
} from "@deckdealr/shared";

import { chunkIds, type CollectionDb } from "./db";

export type CatalogCard = {
  card_key: string;
  name: string;
  set_id: string | null;
  set_name: string | null;
  series_id: string | null;
  series_name: string | null;
  local_id: string | null;
  set_official_count: number | null;
  rarity: string | null;
  language: string;
  image_url: string | null;
  variants: unknown;
  pricing: unknown;
};

function officialCount(cardCount: unknown): number | null {
  if (typeof cardCount !== "object" || cardCount === null) return null;
  const official = (cardCount as { official?: unknown }).official;
  return typeof official === "number" && Number.isInteger(official)
    ? official
    : null;
}

export function toCardRef(card: CatalogCard): CollectionCardRef {
  return {
    card_key: card.card_key,
    name: card.name,
    set_id: card.set_id,
    set_name: card.set_name,
    series_name: card.series_name,
    local_id: card.local_id,
    set_official_count: card.set_official_count,
    rarity: card.rarity,
    language: card.language,
    image_url: card.image_url,
  };
}

export function availableVariants(
  variantsValue: unknown,
  pricingValue: unknown,
): CardmarketVariant[] {
  const variants =
    typeof variantsValue === "object" && variantsValue !== null
      ? (variantsValue as Record<string, unknown>)
      : null;
  const pricing = parseTcgdexCardmarketPricing(pricingValue);
  const available: CardmarketVariant[] = [];

  if (variants?.normal === true) available.push("normal");
  if (variants?.holo === true) available.push("holo");

  if (available.length === 0) {
    if (pricing?.normal.current != null) available.push("normal");
    if (pricing?.holo.current != null) available.push("holo");
  }

  return available.length > 0 ? available : ["normal"];
}

export async function loadCatalogCards(
  supabase: CollectionDb,
  cardKeys: string[],
): Promise<Map<string, CatalogCard>> {
  const unique = [...new Set(cardKeys.filter(Boolean))];
  const catalog = new Map<string, CatalogCard>();
  if (unique.length === 0) return catalog;

  const cards: Array<{
    card_key: string | null;
    name: string | null;
    set_id: string | null;
    local_id: string | null;
    rarity: string | null;
    language: string;
    variants: unknown;
    pricing: unknown;
  }> = [];

  for (const chunk of chunkIds(unique)) {
    const { data, error } = await supabase
      .from("tcgdex_cards")
      .select(
        "card_key, name, set_id, local_id, rarity, language, variants, pricing",
      )
      .in("card_key", chunk);
    if (error) throw error;
    cards.push(...(data ?? []));
  }

  const setIds = [
    ...new Set(
      cards
        .map((card) => card.set_id)
        .filter((setId): setId is string => Boolean(setId)),
    ),
  ];

  const sets = new Map<
    string,
    {
      name: string;
      series_id: string | null;
      card_count: unknown;
    }
  >();
  const series = new Map<string, string>();

  for (const chunk of chunkIds(setIds)) {
    const { data, error } = await supabase
      .from("tcgdex_sets")
      .select("id, name, series_id, card_count, language")
      .eq("language", "fr")
      .in("id", chunk);
    if (error) throw error;
    for (const set of data ?? []) {
      sets.set(set.id, {
        name: set.name,
        series_id: set.series_id,
        card_count: set.card_count,
      });
    }
  }

  const seriesIds = [
    ...new Set(
      [...sets.values()]
        .map((set) => set.series_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  for (const chunk of chunkIds(seriesIds)) {
    const { data, error } = await supabase
      .from("tcgdex_series")
      .select("id, name")
      .eq("language", "fr")
      .in("id", chunk);
    if (error) throw error;
    for (const row of data ?? []) {
      series.set(row.id, row.name);
    }
  }

  for (const card of cards) {
    if (!card.card_key) continue;
    const set = card.set_id ? sets.get(card.set_id) : undefined;
    catalog.set(card.card_key, {
      card_key: card.card_key,
      name: card.name ?? "Carte inconnue",
      set_id: card.set_id,
      set_name: set?.name ?? null,
      series_id: set?.series_id ?? null,
      series_name: set?.series_id ? (series.get(set.series_id) ?? null) : null,
      local_id: card.local_id,
      set_official_count: officialCount(set?.card_count),
      rarity: card.rarity,
      language: card.language,
      image_url: buildTcgdexCardImageUrl(
        card.language,
        set?.series_id ?? null,
        card.set_id,
        card.local_id,
      ),
      variants: card.variants,
      pricing: card.pricing,
    });
  }

  return catalog;
}
