import type {
  CollectionGroupDto,
  CollectionHistoryResponse,
  CollectionItemDto,
  CollectionItemPatch,
  CollectionItemWrite,
  CollectionListResponse,
  CollectionMutationResponse,
  CollectionOwnershipResponse,
  CollectionPeriod,
  CollectionPreferencesResponse,
  CollectionSearchResponse,
  CollectionSetDetailResponse,
  CollectionSetsResponse,
  CollectionSummaryResponse,
  CardmarketVariant,
} from "@deckdealr/shared";

import { api } from "./client";

export type CollectionListFilters = {
  q?: string;
  set?: string;
  rarity?: string;
  condition?: string;
  graded?: "true" | "false";
  unidentified?: "true" | "false";
  unpriced?: "true" | "false";
  sort?: "value" | "change" | "recent" | "name" | "set";
  cursor?: string;
  limit?: number;
  card_key?: string;
  variant?: CardmarketVariant;
};

export function fetchCollectionList(
  filters: CollectionListFilters = {},
): Promise<CollectionListResponse> {
  return api.get<CollectionListResponse>("/api/collection", {
    searchParams: {
      q: filters.q,
      set: filters.set,
      rarity: filters.rarity,
      condition: filters.condition,
      graded: filters.graded,
      unidentified: filters.unidentified,
      unpriced: filters.unpriced,
      sort: filters.sort ?? "value",
      cursor: filters.cursor,
      limit: filters.limit ?? 30,
      card_key: filters.card_key,
      variant: filters.variant,
    },
  });
}

export function fetchCollectionSummary(): Promise<CollectionSummaryResponse> {
  return api.get<CollectionSummaryResponse>("/api/collection/summary");
}

export function fetchCollectionHistory(
  period: CollectionPeriod,
): Promise<CollectionHistoryResponse> {
  return api.get<CollectionHistoryResponse>("/api/collection/history", {
    searchParams: { period },
  });
}

export type CollectionItemDetailResponse = {
  item: CollectionItemDto;
  group: CollectionGroupDto | null;
};

export async function fetchCollectionItemDetail(
  id: string,
): Promise<CollectionItemDetailResponse> {
  const data = await api.get<CollectionItemDetailResponse | CollectionItemDto>(
    `/api/collection/items/${encodeURIComponent(id)}`,
  );
  if (data && typeof data === "object" && "item" in data && data.item) {
    return {
      item: data.item,
      group: "group" in data ? (data.group ?? null) : null,
    };
  }
  return { item: data as CollectionItemDto, group: null };
}

export async function fetchCollectionItem(
  id: string,
): Promise<CollectionItemDto> {
  const detail = await fetchCollectionItemDetail(id);
  return detail.item;
}

export async function addCollectionItem(
  body: CollectionItemWrite,
): Promise<CollectionMutationResponse> {
  const data = await api.post<CollectionMutationResponse | CollectionItemDto>(
    "/api/collection",
    body,
  );
  if (data && typeof data === "object" && "item" in data) {
    return {
      item: data.item,
      merged: "merged" in data ? Boolean(data.merged) : false,
    };
  }
  return { item: data as CollectionItemDto, merged: false };
}

export function patchCollectionItem(
  id: string,
  body: CollectionItemPatch,
): Promise<CollectionMutationResponse | CollectionItemDto> {
  return api.patch<CollectionMutationResponse | CollectionItemDto>(
    `/api/collection/items/${encodeURIComponent(id)}`,
    body,
  );
}

export async function deleteCollectionItem(
  id: string,
): Promise<CollectionItemDto | null> {
  const data = await api.delete<
    { success?: boolean; item?: CollectionItemDto } | CollectionItemDto
  >(`/api/collection/items/${encodeURIComponent(id)}`);
  if (data && typeof data === "object" && "item" in data && data.item) {
    return data.item;
  }
  if (data && typeof data === "object" && "id" in data) {
    return data as CollectionItemDto;
  }
  return null;
}

export function restoreCollectionItem(
  id: string,
  snapshot?: CollectionItemDto | null,
): Promise<CollectionMutationResponse | CollectionItemDto> {
  return api.post(
    `/api/collection/items/${encodeURIComponent(id)}/restore`,
    snapshot ? { item: snapshot } : undefined,
  );
}

export function fetchCollectionOwnership(
  cardKey: string,
  variant?: CardmarketVariant,
): Promise<CollectionOwnershipResponse> {
  return api.get<CollectionOwnershipResponse>("/api/collection/ownership", {
    searchParams: { card_key: cardKey, variant },
  });
}

export function fetchCollectionPreferences(): Promise<CollectionPreferencesResponse> {
  return api.get<CollectionPreferencesResponse>("/api/collection/preferences");
}

export function patchCollectionPreferences(
  body: CollectionPreferencesResponse,
): Promise<CollectionPreferencesResponse> {
  return api.patch<CollectionPreferencesResponse>(
    "/api/collection/preferences",
    body,
  );
}

export function searchCollectionCatalog(
  q: string,
): Promise<CollectionSearchResponse> {
  return api.get<CollectionSearchResponse>("/api/collection/search", {
    searchParams: { q },
  });
}

export function fetchCollectionSets(): Promise<CollectionSetsResponse> {
  return api.get<CollectionSetsResponse>("/api/cards/sets");
}

export function fetchCollectionSet(
  setId: string,
): Promise<CollectionSetDetailResponse> {
  return api.get<CollectionSetDetailResponse>(
    `/api/cards/sets/${encodeURIComponent(setId)}`,
  );
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Fiche is keyed by `cardKey` + `variant`. The list route accepts those
 * filters even though they sit outside the shared Zod query schema.
 * Unidentified groups use `unidentified:<itemId>` as the route key.
 */
export async function fetchCollectionGroup(
  cardKey: string,
  variant: CardmarketVariant,
): Promise<CollectionGroupDto> {
  const unidentifiedId = cardKey.startsWith("unidentified:")
    ? cardKey.slice("unidentified:".length)
    : UUID_RE.test(cardKey)
      ? cardKey
      : null;

  if (unidentifiedId) {
    const detail = await fetchCollectionItemDetail(unidentifiedId);
    if (detail.group) return detail.group;
    throw new Error("Cette carte n’est plus dans votre collection.");
  }

  const data = await fetchCollectionList({
    card_key: cardKey,
    variant,
    limit: 10,
    sort: "name",
  });
  const match = data.groups.find(
    (group) => group.card_key === cardKey && group.variant === variant,
  );
  if (match) return match;
  throw new Error("Cette carte n’est plus dans votre collection.");
}
