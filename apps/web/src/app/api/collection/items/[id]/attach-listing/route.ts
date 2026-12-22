import { NextResponse } from "next/server";
import { z } from "zod";

import { loadHydratedItem } from "@/lib/api/collection";
import {
  isUuid,
  jsonError,
  limitCollectionMutation,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";
import {
  attachCollectionListing,
  CollectionMutationError,
} from "@/lib/collection/mutations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  listing_id: z.string().uuid(),
});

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

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return jsonError("Identifiant d'annonce invalide.", 400);
  }

  try {
    const listedId = await attachCollectionListing(
      auth.supabase,
      id,
      parsed.data.listing_id,
    );
    const item = await loadHydratedItem(
      auth.supabase,
      auth.user.id,
      listedId ?? id,
    );
    return NextResponse.json({ item, listed_id: listedId });
  } catch (error) {
    if (error instanceof CollectionMutationError) {
      return jsonError(error.message, error.status);
    }
    return serverError(
      error,
      "L'annonce n'a pas pu être liée à la collection.",
    );
  }
}
