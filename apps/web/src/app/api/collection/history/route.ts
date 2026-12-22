import type {
  CollectionHistoryResponse,
  CollectionPeriod,
} from "@deckdealr/shared";
import { NextResponse, type NextRequest } from "next/server";

import { loadUserCollectionRows } from "@/lib/api/collection";
import {
  availableCollectionPeriods,
  holdingsFromRows,
  loadPriceSnapshots,
  reconstructCollectionHistory,
} from "@/lib/collection/history";
import {
  jsonError,
  requireCollectionUser,
  serverError,
} from "@/lib/collection/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parsePeriod(value: string | null): CollectionPeriod {
  if (value === "90d" || value === "1y" || value === "all" || value === "30d") {
    return value;
  }
  return "30d";
}

export async function GET(request: NextRequest) {
  const auth = await requireCollectionUser(request);
  if (!auth.ok) return auth.response;

  const rawPeriod = request.nextUrl.searchParams.get("period");
  if (
    rawPeriod != null &&
    rawPeriod !== "30d" &&
    rawPeriod !== "90d" &&
    rawPeriod !== "1y" &&
    rawPeriod !== "all"
  ) {
    return jsonError("Période d'historique invalide.", 400);
  }

  try {
    const period = parsePeriod(rawPeriod);
    const rows = await loadUserCollectionRows(auth.supabase, auth.user.id);
    const snapshots = await loadPriceSnapshots(
      auth.supabase,
      rows
        .map((row) => row.card_key)
        .filter((key): key is string => Boolean(key)),
    );
    const all = reconstructCollectionHistory(
      holdingsFromRows(rows),
      snapshots,
      "all",
    );
    const scoped = reconstructCollectionHistory(
      holdingsFromRows(rows),
      snapshots,
      period,
    );
    const response: CollectionHistoryResponse = {
      period,
      available_periods: availableCollectionPeriods(
        all.points.map((point) => point.date),
        new Date(),
      ),
      history_status: scoped.history_status,
      points: scoped.points,
      quote_date: scoped.quote_date,
    };
    return NextResponse.json(response);
  } catch (error) {
    return serverError(
      error,
      "Impossible de charger l'historique de votre collection.",
    );
  }
}
