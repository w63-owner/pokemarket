import type { ShippingCountry, ShippingEstimate } from "@deckdealr/shared";
import { api } from "./client";

/**
 * Fetches the server-calculated shipping estimate used at checkout.
 *
 * This is a configured estimate, not a live carrier quote. The checkout POST
 * recalculates it before creating the PaymentIntent.
 */
export async function fetchShippingCost(
  listingId: string,
  destCountry: ShippingCountry,
): Promise<ShippingEstimate> {
  return api.get<ShippingEstimate>("/api/checkout", {
    searchParams: {
      listing_id: listingId,
      shipping_country: destCountry,
    },
  });
}
