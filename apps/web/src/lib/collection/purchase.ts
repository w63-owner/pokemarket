import { createAdminClient } from "@/lib/supabase/admin";

import { asNumber, type CollectionDb } from "./db";

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function listingPurchasePrice(listing: {
  reserved_price: number | null;
  display_price: number | null;
}): number | null {
  const reserved = asNumber(listing.reserved_price);
  if (reserved != null) return reserved;
  return asNumber(listing.display_price);
}

/**
 * Adds the purchased card to the buyer's collection after a transaction
 * becomes COMPLETED. Idempotent via unique transaction_id. Never throws
 * to the caller: collection sync must not undo a successful escrow release.
 */
export async function autoAddPurchaseToCollection(
  transactionId: string,
  admin: CollectionDb = createAdminClient() as unknown as CollectionDb,
): Promise<{ added: boolean; reason?: string }> {
  try {
    const { data: tx, error: txError } = await admin
      .from("transactions")
      .select("id, buyer_id, listing_id, listing_title, status")
      .eq("id", transactionId)
      .maybeSingle();
    if (txError) throw txError;
    if (!tx || tx.status !== "COMPLETED") {
      return { added: false, reason: "not_completed" };
    }

    const { data: existing, error: existingError } = await admin
      .from("collection_items")
      .select("id")
      .eq("transaction_id", transactionId)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing) return { added: false, reason: "already_added" };

    const { data: preference, error: preferenceError } = await admin
      .from("collection_preferences")
      .select("auto_add_purchases")
      .eq("user_id", tx.buyer_id)
      .maybeSingle();
    if (preferenceError) throw preferenceError;
    if (preference && preference.auto_add_purchases === false) {
      return { added: false, reason: "preference_disabled" };
    }

    const { data: listing, error: listingError } = await admin
      .from("listings")
      .select(
        "id, title, card_ref_id, card_variant, condition, is_graded, grading_company, grade_note, display_price, reserved_price",
      )
      .eq("id", tx.listing_id)
      .maybeSingle();
    if (listingError) throw listingError;
    if (!listing) return { added: false, reason: "listing_missing" };

    const identified = Boolean(listing.card_ref_id);
    const isGraded = Boolean(listing.is_graded);
    const variant =
      listing.card_variant === "holo" || listing.card_variant === "normal"
        ? listing.card_variant
        : "normal";
    const label = (
      listing.title ||
      tx.listing_title ||
      "Carte à identifier"
    ).slice(0, 140);

    const { error: insertError } = await admin.from("collection_items").insert({
      user_id: tx.buyer_id,
      card_key: identified ? listing.card_ref_id : null,
      variant,
      condition: isGraded
        ? null
        : identified
          ? (listing.condition ?? "NEAR_MINT")
          : listing.condition,
      is_graded: isGraded,
      grading_company: isGraded ? listing.grading_company : null,
      grade_note: isGraded ? listing.grade_note : null,
      quantity: 1,
      purchase_price: listingPurchasePrice(listing),
      purchase_date: todayUtc(),
      source: "purchase",
      status: identified ? "owned" : "unidentified",
      transaction_id: transactionId,
      unidentified_label: identified ? null : label,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return { added: false, reason: "already_added" };
      }
      if (insertError.code === "23503" && identified) {
        const { error: fallbackError } = await admin
          .from("collection_items")
          .insert({
            user_id: tx.buyer_id,
            card_key: null,
            variant,
            condition: listing.condition,
            is_graded: isGraded,
            grading_company: isGraded ? listing.grading_company : null,
            grade_note: isGraded ? listing.grade_note : null,
            quantity: 1,
            purchase_price: listingPurchasePrice(listing),
            purchase_date: todayUtc(),
            source: "purchase",
            status: "unidentified",
            transaction_id: transactionId,
            unidentified_label: label,
          });
        if (fallbackError && fallbackError.code !== "23505")
          throw fallbackError;
        return { added: fallbackError?.code !== "23505" };
      }
      throw insertError;
    }

    return { added: true };
  } catch (error) {
    console.error("[collection] purchase auto-add failed:", error);
    return { added: false, reason: "error" };
  }
}
