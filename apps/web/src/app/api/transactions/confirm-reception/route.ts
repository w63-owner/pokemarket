import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import * as Sentry from "@sentry/nextjs";
import { confirmReceptionSchema } from "@deckdealr/shared";

import { getRequestUserClient } from "@/lib/auth/api";
import { autoAddPurchaseToCollection } from "@/lib/collection/purchase";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mobile parity wrapper around the `confirmReceptionAction` Server Action.
 *
 * Server Actions only accept the cookie-bound session, so the RN client
 * (which holds its session in AsyncStorage and authenticates via Bearer)
 * cannot invoke them directly. This route uses the same escrow RPC and
 * `getRequestUserClient` to obtain a Supabase client that carries the
 * buyer's JWT — required because `release_escrow_funds` verifies
 * `auth.uid()` server-side.
 */
export async function POST(request: Request) {
  try {
    const { user, supabase } = await getRequestUserClient(request);

    if (!user || !supabase) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const json = await request.json().catch(() => null);
    const parsed = confirmReceptionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Paramètres invalides" },
        { status: 400 },
      );
    }

    const { transactionId, conversationId, rating, comment } = parsed.data;

    // Pre-fetch the transaction to (a) verify ownership and releasable state
    // before hitting the RPC, and (b) capture the seller_id needed for
    // the optional review insertion below. COMPLETED is accepted so a client
    // can safely retry after the idempotent escrow RPC succeeded but before
    // it received the HTTP response.
    const { data: tx, error: fetchError } = await supabase
      .from("transactions")
      .select("buyer_id, seller_id, listing_id, status")
      .eq("id", transactionId)
      .eq("buyer_id", user.id)
      .in("status", ["SHIPPED", "COMPLETED"])
      .single();

    if (fetchError || !tx) {
      return NextResponse.json(
        { error: "Transaction introuvable ou action non autorisée" },
        { status: 404 },
      );
    }

    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("listing_id", tx.listing_id)
      .eq("buyer_id", tx.buyer_id)
      .eq("seller_id", tx.seller_id)
      .single();

    if (conversationError || !conversation) {
      return NextResponse.json(
        { error: "La conversation ne correspond pas à cette transaction" },
        { status: 400 },
      );
    }

    const { data: released, error: rpcError } = await supabase.rpc(
      "release_escrow_funds",
      { p_transaction_id: transactionId, p_buyer_id: user.id },
    );

    if (rpcError) {
      if (rpcError.code === "42501") {
        return NextResponse.json(
          {
            error:
              "Action non autorisée : seul l'acheteur peut confirmer la réception",
          },
          { status: 403 },
        );
      }
      if (rpcError.code === "P0001") {
        return NextResponse.json(
          {
            error:
              "Cette commande ne peut pas être finalisée dans son état actuel",
          },
          { status: 409 },
        );
      }
      Sentry.captureException(rpcError);
      console.error("[confirm-reception] RPC error:", rpcError);
      return NextResponse.json(
        { error: "Erreur lors de la finalisation de la commande" },
        { status: 500 },
      );
    }

    if (!released) {
      return NextResponse.json(
        { error: "Échec de la libération de l'escrow" },
        { status: 500 },
      );
    }

    if (rating !== undefined) {
      const { error: reviewError } = await supabase.from("reviews").insert({
        transaction_id: transactionId,
        reviewer_id: user.id,
        reviewee_id: tx.seller_id,
        rating,
        ...(comment && { comment }),
      });

      if (reviewError && reviewError.code !== "23505") {
        // Non-blocking: escrow is released, the buyer is unblocked.
        console.error("[confirm-reception] review insert failed:", reviewError);
      }
    }

    const admin = createAdminClient();
    const { data: existingMessage, error: messageLookupError } = await admin
      .from("messages")
      .select("id")
      .eq("conversation_id", conversationId)
      .eq("message_type", "sale_completed")
      .contains("metadata", { transaction_id: transactionId })
      .maybeSingle();

    if (messageLookupError) {
      console.error(
        "[confirm-reception] message lookup failed:",
        messageLookupError,
      );
    }

    if (!existingMessage) {
      const { error: msgError } = await admin.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: "Vente finalisée",
        message_type: "sale_completed",
        metadata: {
          transaction_id: transactionId,
          ...(rating !== undefined && { rating }),
          ...(comment && { comment }),
        },
      });

      if (msgError) {
        console.error("[confirm-reception] message insert failed:", msgError);
      }
    }

    // Bust the SSR caches consumed by the web app. Mobile clients
    // invalidate their own React Query keys client-side.
    revalidatePath("/wallet");
    revalidatePath("/orders");
    revalidatePath(`/orders/${transactionId}`);

    await autoAddPurchaseToCollection(transactionId);

    return NextResponse.json({ success: true });
  } catch (err) {
    Sentry.captureException(err);
    console.error("[confirm-reception] Unexpected error:", err);
    return NextResponse.json(
      { error: "Erreur serveur inattendue" },
      { status: 500 },
    );
  }
}
