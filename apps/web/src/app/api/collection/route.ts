import {
  collectionItemWriteSchema,
  collectionListQuerySchema,
  type CollectionListResponse,
} from "@deckdealr/shared";
import { NextResponse, type NextRequest } from "next/server";

import {
  hydrateCollection,
  loadUserCollectionRows,
} from "@/lib/api/collection";
import {
  jsonError,
  limitCollectionMutation,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";
import {
  addCollectionItem,
  CollectionMutationError,
} from "@/lib/collection/mutations";
import { matchesListFilters, sortGroups } from "@/lib/collection/valuation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const parsed = collectionListQuerySchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? undefined,
    set: request.nextUrl.searchParams.get("set") ?? undefined,
    rarity: request.nextUrl.searchParams.get("rarity") ?? undefined,
    condition: request.nextUrl.searchParams.get("condition") ?? undefined,
    graded: request.nextUrl.searchParams.get("graded") ?? undefined,
    unidentified: request.nextUrl.searchParams.get("unidentified") ?? undefined,
    unpriced: request.nextUrl.searchParams.get("unpriced") ?? undefined,
    sort: request.nextUrl.searchParams.get("sort") ?? undefined,
    cursor: request.nextUrl.searchParams.get("cursor") ?? undefined,
    limit: request.nextUrl.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return jsonError("Filtres de collection invalides.", 400);
  }

  try {
    const rows = await loadUserCollectionRows(auth.supabase, auth.user.id);
    const hydrated = await hydrateCollection(auth.supabase, rows);
    const cardKey = request.nextUrl.searchParams.get("card_key") ?? undefined;
    const variantParam = request.nextUrl.searchParams.get("variant");
    const variant =
      variantParam === "normal" || variantParam === "holo"
        ? variantParam
        : undefined;

    const filtered = sortGroups(
      hydrated.groups.filter((group) =>
        matchesListFilters(group, {
          q: parsed.data.q,
          set: parsed.data.set,
          rarity: parsed.data.rarity,
          condition: parsed.data.condition,
          graded:
            parsed.data.graded == null
              ? undefined
              : parsed.data.graded === "true",
          unidentified:
            parsed.data.unidentified == null
              ? undefined
              : parsed.data.unidentified === "true",
          unpriced:
            parsed.data.unpriced == null
              ? undefined
              : parsed.data.unpriced === "true",
          card_key: cardKey,
          variant,
        }),
      ),
      parsed.data.sort,
    );

    let start = 0;
    if (parsed.data.cursor) {
      const cursorIndex = filtered.findIndex((group) =>
        group.items.some((item) => item.id === parsed.data.cursor),
      );
      start = cursorIndex >= 0 ? cursorIndex + 1 : 0;
    }

    const page = filtered.slice(start, start + parsed.data.limit);
    const last = page.at(-1);
    const next_cursor =
      start + parsed.data.limit < filtered.length
        ? (last?.items[0]?.id ?? null)
        : null;

    const response: CollectionListResponse = {
      groups: page,
      totals: hydrated.totals,
      next_cursor,
    };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(error, "Impossible de charger votre collection.");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const limited = await limitCollectionMutation(auth.user.id);
  if (limited) return limited;

  const json = await request.json().catch(() => null);
  const parsed = collectionItemWriteSchema.safeParse(json);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Données de collection invalides.",
      400,
    );
  }

  try {
    const result = await addCollectionItem(
      auth.supabase,
      auth.user.id,
      parsed.data,
    );
    return NextResponse.json(result, { status: result.merged ? 200 : 201 });
  } catch (error) {
    if (error instanceof CollectionMutationError) {
      return jsonError(error.message, error.status);
    }
    return serverError(error, "La carte n'a pas pu être ajoutée.");
  }
}
