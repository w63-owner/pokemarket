import type { CollectionSummaryResponse } from "@deckdealr/shared";
import { NextResponse } from "next/server";

import {
  hydrateCollection,
  loadUserCollectionRows,
} from "@/lib/api/collection";
import { requireCollectionUser, serverError } from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  try {
    const rows = await loadUserCollectionRows(auth.supabase, auth.user.id);
    const hydrated = await hydrateCollection(auth.supabase, rows);
    const sparkline = hydrated.historyPoints.slice(-30);
    const response: CollectionSummaryResponse = {
      has_collection:
        hydrated.totals.copy_count > 0 ||
        hydrated.totals.unidentified_count > 0,
      totals: hydrated.totals,
      sparkline,
    };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(error, "Impossible de charger le résumé de collection.");
  }
}
