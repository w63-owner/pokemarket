import {
  cardKeySchema,
  countsTowardCollectionValue,
  type CollectionOwnershipResponse,
} from "@deckdealr/shared";
import { NextResponse, type NextRequest } from "next/server";

import {
  jsonError,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const parsedKey = cardKeySchema.safeParse(
    request.nextUrl.searchParams.get("card_key"),
  );
  if (!parsedKey.success) {
    return jsonError("Identifiant de carte invalide.", 400);
  }

  const variantParam = request.nextUrl.searchParams.get("variant");
  if (
    variantParam != null &&
    variantParam !== "normal" &&
    variantParam !== "holo"
  ) {
    return jsonError("Variante de carte invalide.", 400);
  }

  try {
    let query = auth.supabase
      .from("collection_items")
      .select("id, quantity, variant, status, card_key")
      .eq("user_id", auth.user.id)
      .eq("card_key", parsedKey.data);

    if (variantParam) query = query.eq("variant", variantParam);

    const { data, error } = await query;
    if (error) throw error;

    const ownedRows = (data ?? []).filter((row) =>
      countsTowardCollectionValue(
        row.status as "owned" | "listed" | "sold" | "unidentified",
      ),
    );
    const quantity = ownedRows.reduce((sum, row) => sum + row.quantity, 0);
    const first = ownedRows[0];
    const response: CollectionOwnershipResponse = {
      owned: quantity > 0,
      quantity,
      group_key: first ? `${first.card_key}:${first.variant}` : null,
    };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(error, "Impossible de vérifier votre collection.");
  }
}
