import { useCallback, useState } from "react";
import type { CheckoutRequest } from "@deckdealr/shared";

import type { PaymentResult } from "./types";

export type { PaymentResult } from "./types";

/**
 * The Expo app uses Stripe's native PaymentSheet. Keep the web preview safe:
 * never create a checkout transaction that this client cannot complete.
 */
export function usePayment() {
  const [isProcessing, setIsProcessing] = useState(false);

  const startPayment = useCallback(
    async (_input: CheckoutRequest): Promise<PaymentResult> => {
      setIsProcessing(true);
      setIsProcessing(false);
      return {
        status: "failed",
        transactionId: "",
        error: "Le paiement est disponible dans l’application iOS ou Android.",
      };
    },
    [],
  );

  return { startPayment, isProcessing };
}
