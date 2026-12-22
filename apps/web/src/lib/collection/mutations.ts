import {
  COLLECTION_QUANTITY_MAX,
  type CollectionItemPatch,
  type CollectionItemWrite,
} from "@deckdealr/shared";

import { loadHydratedItem } from "@/lib/api/collection";

import { asNumber, type CollectionDb, type CollectionItemRow } from "./db";
import {
  rememberDeletedItem,
  takeDeletedItem,
  peekDeletedItem,
} from "./restore-cache";

export class CollectionMutationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function moneyOrNull(value: number | null | undefined): number | null {
  if (value == null) return null;
  return Math.round(value * 100) / 100;
}

function sameMoney(
  left: number | null | undefined,
  right: number | null | undefined,
) {
  const a = moneyOrNull(left ?? null);
  const b = moneyOrNull(right ?? null);
  if (a == null && b == null) return true;
  return a === b;
}

async function findMergeTarget(
  supabase: CollectionDb,
  userId: string,
  input: CollectionItemWrite,
): Promise<CollectionItemRow | null> {
  if (!input.card_key) return null;

  let query = supabase
    .from("collection_items")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "owned")
    .eq("card_key", input.card_key)
    .eq("variant", input.variant)
    .eq("is_graded", input.is_graded);

  if (input.is_graded) {
    query = query
      .eq("grading_company", input.grading_company ?? "")
      .eq("grade_note", input.grade_note ?? 0);
  } else if (input.condition) {
    query = query.eq("condition", input.condition);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (
    (data ?? []).find((row) =>
      sameMoney(asNumber(row.purchase_price), input.purchase_price ?? null),
    ) ?? null
  );
}

export async function addCollectionItem(
  supabase: CollectionDb,
  userId: string,
  input: CollectionItemWrite,
) {
  if (input.card_key) {
    const { data: card, error } = await supabase
      .from("tcgdex_cards")
      .select("card_key")
      .eq("card_key", input.card_key)
      .maybeSingle();
    if (error) throw error;
    if (!card?.card_key) {
      throw new CollectionMutationError("Carte catalogue introuvable.", 404);
    }
  }

  const existing = await findMergeTarget(supabase, userId, input);
  if (existing) {
    const nextQuantity = existing.quantity + input.quantity;
    if (nextQuantity > COLLECTION_QUANTITY_MAX) {
      throw new CollectionMutationError(
        "La quantité maximale par exemplaire est de 99.",
        400,
      );
    }
    const { error } = await supabase
      .from("collection_items")
      .update({ quantity: nextQuantity })
      .eq("id", existing.id)
      .eq("user_id", userId);
    if (error) throw error;
    const item = await loadHydratedItem(supabase, userId, existing.id);
    if (!item) {
      throw new CollectionMutationError("Exemplaire introuvable.", 404);
    }
    return { item, merged: true };
  }

  const unidentified = input.card_key == null;
  const { data, error } = await supabase
    .from("collection_items")
    .insert({
      user_id: userId,
      card_key: input.card_key,
      variant: input.variant,
      condition: input.is_graded
        ? null
        : (input.condition ?? (unidentified ? null : "NEAR_MINT")),
      is_graded: input.is_graded,
      grading_company: input.is_graded ? (input.grading_company ?? null) : null,
      grade_note: input.is_graded ? (input.grade_note ?? null) : null,
      quantity: input.quantity,
      purchase_price: moneyOrNull(input.purchase_price ?? null),
      purchase_date: input.purchase_date ?? null,
      custom_value: moneyOrNull(input.custom_value ?? null),
      note: input.note ?? null,
      source: input.source,
      status: unidentified ? "unidentified" : "owned",
      unidentified_label: unidentified
        ? (input.unidentified_label ?? null)
        : null,
    })
    .select("id")
    .single();
  if (error) throw error;
  const item = await loadHydratedItem(supabase, userId, data.id);
  if (!item) {
    throw new CollectionMutationError("Exemplaire introuvable.", 404);
  }
  return { item, merged: false };
}

async function loadOwnedRow(
  supabase: CollectionDb,
  userId: string,
  itemId: string,
): Promise<CollectionItemRow> {
  const { data, error } = await supabase
    .from("collection_items")
    .select("*")
    .eq("id", itemId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new CollectionMutationError("Exemplaire introuvable.", 404);
  }
  return data;
}

export async function patchCollectionItem(
  supabase: CollectionDb,
  userId: string,
  itemId: string,
  patch: CollectionItemPatch,
) {
  const current = await loadOwnedRow(supabase, userId, itemId);

  if (patch.quantity === 0) {
    return deleteCollectionItem(supabase, userId, itemId);
  }

  const nextCardKey = patch.card_key ?? current.card_key;
  const nextGraded = patch.is_graded ?? current.is_graded;
  const nextCondition =
    patch.condition === undefined ? current.condition : patch.condition;
  const nextCompany =
    patch.grading_company === undefined
      ? current.grading_company
      : patch.grading_company;
  const nextGrade =
    patch.grade_note === undefined ? current.grade_note : patch.grade_note;

  if (nextCardKey) {
    const { data: card, error } = await supabase
      .from("tcgdex_cards")
      .select("card_key")
      .eq("card_key", nextCardKey)
      .maybeSingle();
    if (error) throw error;
    if (!card?.card_key) {
      throw new CollectionMutationError("Carte catalogue introuvable.", 404);
    }
  }

  const nextStatus = nextCardKey
    ? current.status === "unidentified"
      ? "owned"
      : current.status
    : "unidentified";

  if (nextGraded && (!nextCompany || nextGrade == null)) {
    throw new CollectionMutationError(
      "État de la carte ou informations de gradation requises",
      400,
    );
  }
  if (!nextGraded && nextCardKey && !nextCondition) {
    throw new CollectionMutationError(
      "État de la carte ou informations de gradation requises",
      400,
    );
  }

  const { error } = await supabase
    .from("collection_items")
    .update({
      variant: patch.variant ?? current.variant,
      condition: nextGraded ? null : nextCondition,
      is_graded: nextGraded,
      grading_company: nextGraded ? nextCompany : null,
      grade_note: nextGraded ? nextGrade : null,
      quantity: patch.quantity ?? current.quantity,
      purchase_price:
        patch.purchase_price === undefined
          ? current.purchase_price
          : moneyOrNull(patch.purchase_price),
      purchase_date:
        patch.purchase_date === undefined
          ? current.purchase_date
          : patch.purchase_date,
      custom_value:
        patch.custom_value === undefined
          ? current.custom_value
          : moneyOrNull(patch.custom_value),
      note: patch.note === undefined ? current.note : patch.note,
      card_key: nextCardKey,
      status: nextStatus,
      unidentified_label: nextCardKey ? null : current.unidentified_label,
    })
    .eq("id", itemId)
    .eq("user_id", userId);
  if (error) throw error;

  const item = await loadHydratedItem(supabase, userId, itemId);
  if (!item) {
    throw new CollectionMutationError("Exemplaire introuvable.", 404);
  }
  return { item, merged: false, deleted: false as const };
}

export async function deleteCollectionItem(
  supabase: CollectionDb,
  userId: string,
  itemId: string,
) {
  const current = await loadOwnedRow(supabase, userId, itemId);
  const { error } = await supabase
    .from("collection_items")
    .delete()
    .eq("id", itemId)
    .eq("user_id", userId);
  if (error) throw error;
  rememberDeletedItem(userId, current);
  const catalogItem = await hydrateDeleted(current);
  return { item: catalogItem, merged: false, deleted: true as const };
}

async function hydrateDeleted(row: CollectionItemRow) {
  return {
    id: row.id,
    card_key: row.card_key,
    variant: row.variant === "holo" ? ("holo" as const) : ("normal" as const),
    condition: row.condition,
    is_graded: row.is_graded,
    grading_company: row.grading_company,
    grade_note: asNumber(row.grade_note),
    quantity: row.quantity,
    purchase_price: asNumber(row.purchase_price),
    purchase_date: row.purchase_date,
    custom_value: asNumber(row.custom_value),
    note: row.note,
    source: row.source,
    status: row.status,
    listing_id: row.listing_id,
    transaction_id: row.transaction_id,
    unidentified_label: row.unidentified_label,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function restoreCollectionItem(
  supabase: CollectionDb,
  userId: string,
  itemId: string,
  snapshot?: Partial<CollectionItemRow> | null,
) {
  const { data: existing } = await supabase
    .from("collection_items")
    .select("id")
    .eq("id", itemId)
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) {
    const item = await loadHydratedItem(supabase, userId, itemId);
    if (!item) {
      throw new CollectionMutationError("Exemplaire introuvable.", 404);
    }
    return { item, merged: false };
  }

  const cached = peekDeletedItem(userId, itemId);
  const row =
    cached ??
    (snapshot?.id === itemId ? (snapshot as CollectionItemRow) : null);
  if (!row || (row.user_id && row.user_id !== userId)) {
    throw new CollectionMutationError(
      "Impossible d'annuler le retrait de cette carte.",
      404,
    );
  }

  const { error } = await supabase.from("collection_items").insert({
    id: itemId,
    user_id: userId,
    card_key: row.card_key ?? null,
    variant: row.variant ?? "normal",
    condition: row.condition ?? null,
    is_graded: row.is_graded ?? false,
    grading_company: row.grading_company ?? null,
    grade_note: row.grade_note ?? null,
    quantity: row.quantity ?? 1,
    purchase_price: row.purchase_price ?? null,
    purchase_date: row.purchase_date ?? null,
    custom_value: row.custom_value ?? null,
    note: row.note ?? null,
    source: row.source ?? "search",
    status: row.status ?? (row.card_key ? "owned" : "unidentified"),
    listing_id: row.listing_id ?? null,
    transaction_id: row.transaction_id ?? null,
    unidentified_label: row.unidentified_label ?? null,
  });
  if (error) throw error;
  takeDeletedItem(userId, itemId);

  const item = await loadHydratedItem(supabase, userId, itemId);
  if (!item) {
    throw new CollectionMutationError("Exemplaire introuvable.", 404);
  }
  return { item, merged: false };
}

export async function attachCollectionListing(
  supabase: CollectionDb,
  itemId: string,
  listingId: string,
) {
  const { data, error } = await supabase.rpc("collection_attach_listing", {
    p_item_id: itemId,
    p_listing_id: listingId,
  });
  if (error) {
    if (error.code === "P0002") {
      throw new CollectionMutationError(
        "Exemplaire ou annonce introuvable.",
        404,
      );
    }
    if (error.code === "P0001") {
      throw new CollectionMutationError(
        "Cet exemplaire ne peut pas être mis en vente.",
        409,
      );
    }
    if (error.code === "42501") {
      throw new CollectionMutationError("Non authentifié", 401);
    }
    throw error;
  }
  return data;
}
