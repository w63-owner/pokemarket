import { collectionItemPatchSchema } from "@deckdealr/shared";
import { NextResponse } from "next/server";

import {
  hydrateCollection,
  loadHydratedItem,
  loadUserCollectionRows,
} from "@/lib/api/collection";
import {
  isUuid,
  jsonError,
  limitCollectionMutation,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";
import {
  CollectionMutationError,
  deleteCollectionItem,
  patchCollectionItem,
} from "@/lib/collection/mutations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Identifiant d'exemplaire invalide.", 400);

  try {
    const item = await loadHydratedItem(auth.supabase, auth.user.id, id);
    if (!item) return jsonError("Exemplaire introuvable.", 404);

    const rows = await loadUserCollectionRows(auth.supabase, auth.user.id);
    const hydrated = await hydrateCollection(auth.supabase, rows);
    const group =
      hydrated.groups.find((entry) =>
        entry.items.some((copy) => copy.id === item.id),
      ) ?? null;

    return NextResponse.json({ item, group });
  } catch (error) {
    return serverError(error, "Impossible de charger cet exemplaire.");
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const limited = await limitCollectionMutation(auth.user.id);
  if (limited) return limited;

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Identifiant d'exemplaire invalide.", 400);

  const json = await request.json().catch(() => null);
  const parsed = collectionItemPatchSchema.safeParse(json);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? "Modification invalide.",
      400,
    );
  }

  try {
    const result = await patchCollectionItem(
      auth.supabase,
      auth.user.id,
      id,
      parsed.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CollectionMutationError) {
      return jsonError(error.message, error.status);
    }
    return serverError(error, "L'exemplaire n'a pas pu être modifié.");
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const limited = await limitCollectionMutation(auth.user.id);
  if (limited) return limited;

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Identifiant d'exemplaire invalide.", 400);

  try {
    const item = await loadHydratedItem(auth.supabase, auth.user.id, id);
    if (!item) return jsonError("Exemplaire introuvable.", 404);
    await deleteCollectionItem(auth.supabase, auth.user.id, id);
    return NextResponse.json({ success: true, item });
  } catch (error) {
    if (error instanceof CollectionMutationError) {
      return jsonError(error.message, error.status);
    }
    return serverError(error, "L'exemplaire n'a pas pu être retiré.");
  }
}
