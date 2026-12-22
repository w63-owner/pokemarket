import type {
  CardmarketVariant,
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
  OcrResponse,
} from "@deckdealr/shared";
import { createClient } from "@/lib/supabase/client";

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

export type CollectionDeleteResponse = {
  success: true;
  item: CollectionItemDto;
};

export type CollectionPatchResponse = CollectionMutationResponse & {
  deleted?: boolean;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class CollectionApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CollectionApiError";
    this.status = status;
  }
}

async function readErrorMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
  } | null;
  return typeof body?.error === "string" ? body.error : fallback;
}

async function requestJson<T>(
  input: string,
  init: RequestInit | undefined,
  fallbackError: string,
): Promise<T> {
  const response = await fetch(input, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new CollectionApiError(
      await readErrorMessage(response, fallbackError),
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function toSearchParams(filters: CollectionListFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  return params;
}

function isGroupDto(value: unknown): value is CollectionGroupDto {
  return (
    typeof value === "object" &&
    value !== null &&
    "items" in value &&
    Array.isArray((value as CollectionGroupDto).items)
  );
}

function isItemDto(value: unknown): value is CollectionItemDto {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof (value as CollectionItemDto).id === "string" &&
    "quantity" in value
  );
}

function unwrapItem(payload: unknown): CollectionItemDto {
  if (isItemDto(payload)) return payload;
  if (
    typeof payload === "object" &&
    payload !== null &&
    "item" in payload &&
    isItemDto((payload as { item: unknown }).item)
  ) {
    return (payload as { item: CollectionItemDto }).item;
  }
  throw new CollectionApiError("Exemplaire introuvable.", 404);
}

function unwrapGroup(payload: unknown): CollectionGroupDto | null {
  if (isGroupDto(payload)) return payload;
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    if (isGroupDto(record.group)) return record.group;
    if (isItemDto(record.item) || isItemDto(payload)) {
      return groupFromItem(unwrapItem(payload));
    }
    if (Array.isArray(record.items) && record.items.every(isItemDto)) {
      const items = record.items as CollectionItemDto[];
      if (items.length === 0) return null;
      return groupFromItems(items);
    }
  }
  return null;
}

function unidentifiedItemId(cardKey: string): string | null {
  if (!cardKey.startsWith("unidentified:")) return null;
  const id = cardKey.slice("unidentified:".length);
  return UUID_RE.test(id) ? id : null;
}

function groupFromItem(item: CollectionItemDto): CollectionGroupDto {
  return groupFromItems([item]);
}

function groupFromItems(items: CollectionItemDto[]): CollectionGroupDto {
  const first = items[0];
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const lineValues = items
    .map((item) => item.line_value)
    .filter((value): value is number => value != null);
  const conditions = [
    ...new Set(
      items
        .map((item) => item.condition)
        .filter((value): value is NonNullable<typeof value> => value != null),
    ),
  ];

  return {
    group_key: `${first.card_key ?? first.id}:${first.variant}`,
    card_key: first.card_key,
    variant: first.variant,
    card: first.card,
    quantity,
    line_value: lineValues.length
      ? lineValues.reduce((sum, value) => sum + value, 0)
      : null,
    unit_value: first.unit_value,
    trend_30d_percent: first.trend_30d_percent,
    conditions,
    is_graded: items.some((item) => item.is_graded),
    listed: items.some((item) => item.status === "listed"),
    unidentified: items.some((item) => item.status === "unidentified"),
    unpriced: items.every((item) => item.unit_value == null),
    items,
  };
}

export async function fetchCollectionList(
  filters: CollectionListFilters = {},
): Promise<CollectionListResponse> {
  const params = toSearchParams({ limit: 30, sort: "value", ...filters });
  return requestJson<CollectionListResponse>(
    `/api/collection?${params}`,
    undefined,
    "Impossible de charger votre collection.",
  );
}

export async function fetchCollectionSummary(): Promise<CollectionSummaryResponse> {
  return requestJson<CollectionSummaryResponse>(
    "/api/collection/summary",
    undefined,
    "Impossible de charger le résumé de votre collection.",
  );
}

export async function fetchCollectionHistory(
  period: CollectionPeriod,
): Promise<CollectionHistoryResponse> {
  const params = new URLSearchParams({ period });
  return requestJson<CollectionHistoryResponse>(
    `/api/collection/history?${params}`,
    undefined,
    "Impossible de charger l’historique de valeur.",
  );
}

export async function fetchCollectionItem(
  id: string,
): Promise<CollectionItemDto> {
  const payload = await requestJson<unknown>(
    `/api/collection/items/${encodeURIComponent(id)}`,
    undefined,
    "Impossible de charger cet exemplaire.",
  );
  return unwrapItem(payload);
}

async function fetchGroupByItemId(id: string): Promise<CollectionGroupDto> {
  const payload = await requestJson<unknown>(
    `/api/collection/items/${encodeURIComponent(id)}`,
    undefined,
    "Impossible de charger cette carte.",
  );
  const group = unwrapGroup(payload);
  if (!group) {
    throw new CollectionApiError(
      "Cette carte n’est pas dans votre collection.",
      404,
    );
  }
  return group;
}

export async function fetchCollectionGroup(
  cardKey: string,
  variant: CardmarketVariant,
): Promise<CollectionGroupDto> {
  const unidentifiedId = unidentifiedItemId(cardKey);
  if (unidentifiedId) {
    return fetchGroupByItemId(unidentifiedId);
  }

  if (UUID_RE.test(cardKey)) {
    return fetchGroupByItemId(cardKey);
  }

  const list = await fetchCollectionList({
    card_key: cardKey,
    variant,
    limit: 1,
    sort: "recent",
  });
  const match = list.groups.find(
    (group) => group.card_key === cardKey && group.variant === variant,
  );
  if (!match) {
    throw new CollectionApiError(
      "Cette carte n’est pas dans votre collection.",
      404,
    );
  }
  return match;
}

export async function addCollectionItem(
  body: CollectionItemWrite,
): Promise<CollectionMutationResponse> {
  return requestJson<CollectionMutationResponse>(
    "/api/collection",
    { method: "POST", body: JSON.stringify(body) },
    "Impossible d’ajouter cette carte.",
  );
}

export async function patchCollectionItem(
  id: string,
  body: CollectionItemPatch,
): Promise<CollectionPatchResponse> {
  return requestJson<CollectionPatchResponse>(
    `/api/collection/items/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(body) },
    "Impossible de modifier cet exemplaire.",
  );
}

export async function deleteCollectionItem(
  id: string,
): Promise<CollectionDeleteResponse> {
  return requestJson<CollectionDeleteResponse>(
    `/api/collection/items/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Impossible de retirer cet exemplaire.",
  );
}

export async function restoreCollectionItem(
  id: string,
  snapshot?: CollectionItemDto,
): Promise<CollectionMutationResponse> {
  return requestJson<CollectionMutationResponse>(
    `/api/collection/items/${encodeURIComponent(id)}/restore`,
    {
      method: "POST",
      body: JSON.stringify(snapshot ? { item: snapshot } : {}),
    },
    "Impossible de restaurer cet exemplaire.",
  );
}

export async function fetchCollectionOwnership(
  cardKey: string,
  variant?: CardmarketVariant,
): Promise<CollectionOwnershipResponse> {
  const params = new URLSearchParams({ card_key: cardKey });
  if (variant) params.set("variant", variant);
  return requestJson<CollectionOwnershipResponse>(
    `/api/collection/ownership?${params}`,
    undefined,
    "Impossible de vérifier la possession de cette carte.",
  );
}

export async function fetchCollectionPreferences(): Promise<CollectionPreferencesResponse> {
  return requestJson<CollectionPreferencesResponse>(
    "/api/collection/preferences",
    undefined,
    "Impossible de charger vos préférences.",
  );
}

export async function patchCollectionPreferences(
  autoAddPurchases: boolean,
): Promise<CollectionPreferencesResponse> {
  return requestJson<CollectionPreferencesResponse>(
    "/api/collection/preferences",
    {
      method: "PATCH",
      body: JSON.stringify({ auto_add_purchases: autoAddPurchases }),
    },
    "Impossible d’enregistrer vos préférences.",
  );
}

export async function searchCollectionCatalog(
  query: string,
): Promise<CollectionSearchResponse> {
  const params = new URLSearchParams({ q: query });
  return requestJson<CollectionSearchResponse>(
    `/api/collection/search?${params}`,
    undefined,
    "La recherche catalogue est indisponible.",
  );
}

export async function fetchCollectionSets(): Promise<CollectionSetsResponse> {
  return requestJson<CollectionSetsResponse>(
    "/api/cards/sets",
    undefined,
    "Impossible de charger les extensions.",
  );
}

export async function fetchCollectionSet(
  setId: string,
): Promise<CollectionSetDetailResponse> {
  return requestJson<CollectionSetDetailResponse>(
    `/api/cards/sets/${encodeURIComponent(setId)}`,
    undefined,
    "Impossible de charger cette extension.",
  );
}

export async function analyzeCollectionScan(
  imageUrl: string,
  signal?: AbortSignal,
): Promise<OcrResponse> {
  return requestJson<OcrResponse>(
    "/api/ocr",
    {
      method: "POST",
      body: JSON.stringify({ image_url: imageUrl }),
      signal,
    },
    "L’analyse de la carte a échoué.",
  );
}

export async function uploadCollectionScanImage(file: File): Promise<{
  publicUrl: string;
  storagePath: string;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new CollectionApiError("Authentification requise.", 401);
  }

  const extension = file.type === "image/png" ? "png" : "webp";
  const storagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from("listing-images")
    .upload(storagePath, file, {
      contentType: file.type || "image/webp",
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error("Impossible d’envoyer la photo pour l’analyse.");
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("listing-images").getPublicUrl(storagePath);

  return { publicUrl, storagePath };
}

export async function removeCollectionScanImage(storagePath: string) {
  const supabase = createClient();
  await supabase.storage.from("listing-images").remove([storagePath]);
}

export function collectionGroupHref(group: {
  card_key: string | null;
  group_key: string;
  variant: CardmarketVariant;
}): string {
  const key = group.card_key ?? group.group_key;
  const params = new URLSearchParams({ variant: group.variant });
  return `/profile/collection/${encodeURIComponent(key)}?${params}`;
}

export function sellCollectionHref(item: CollectionItemDto): string {
  const params = new URLSearchParams();
  params.set("collection_item_id", item.id);
  if (item.card_key) params.set("card_key", item.card_key);
  params.set("variant", item.variant);
  params.set("condition", item.condition ?? "");
  return `/sell?${params}`;
}
