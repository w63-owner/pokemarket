import {
  initPaymentSheet,
  PaymentSheetError,
  presentPaymentSheet,
} from "@stripe/stripe-react-native";
import { Platform } from "react-native";

import { createSetupIntent } from "@/lib/api/payment-methods";
import { env } from "@/lib/env";

export async function preparePaymentMethodSheet({
  primaryColor,
}: {
  primaryColor: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { client_secret, customer_id, customer_session_client_secret } =
      await createSetupIntent();

    const result = await initPaymentSheet({
      merchantDisplayName: "TheDeckDealr",
      setupIntentClientSecret: client_secret,
      customerId: customer_id,
      customerSessionClientSecret: customer_session_client_secret,
      appearance: {
        colors: { primary: primaryColor },
        shapes: { borderRadius: 12 },
      },
      returnURL: "deckdealr://stripe-redirect",
      ...(Platform.OS === "android"
        ? {
            googlePay: {
              merchantCountryCode: "FR",
              currencyCode: "EUR",
              testEnv: !env.STRIPE_PUBLISHABLE_KEY.startsWith("pk_live_"),
            },
          }
        : {}),
    });

    return result.error
      ? { ok: false, error: result.error.message }
      : { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Erreur réseau",
    };
  }
}

export async function presentPaymentMethodSheet(): Promise<
  | { status: "succeeded" }
  | { status: "cancelled" }
  | { status: "failed"; error: string }
> {
  const result = await presentPaymentSheet();

  if (!result.error) {
    return { status: "succeeded" };
  }

  return result.error.code === PaymentSheetError.Canceled
    ? { status: "cancelled" }
    : { status: "failed", error: result.error.message };
}
