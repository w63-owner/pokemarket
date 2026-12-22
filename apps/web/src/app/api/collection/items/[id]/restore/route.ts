import { NextResponse } from "next/server";

import {
  isUuid,
  jsonError,
  limitCollectionMutation,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";
import {
  CollectionMutationError,
  restoreCollectionItem,
} from "@/lib/collection/mutations";
import type { CollectionItemRow } from "@/lib/collection/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const limited = await limitCollectionMutation(auth.user.id);
  if (limited) return limited;

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Identifiant d'exemplaire invalide.", 400);

  const json = (await request.json().catch(() => null)) as
    | Partial<CollectionItemRow>
    | { item?: Partial<CollectionItemRow> }
    | null;
  const snapshot =
    json && "item" in json && json.item
      ? json.item
      : ((json as Partial<CollectionItemRow> | null) ?? null);

  try {
    const result = await restoreCollectionItem(
      auth.supabase,
      auth.user.id,
      id,
      snapshot,
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CollectionMutationError) {
      return jsonError(error.message, error.status);
    }
    return serverError(error, "Le retrait n'a pas pu être annulé.");
  }
}
