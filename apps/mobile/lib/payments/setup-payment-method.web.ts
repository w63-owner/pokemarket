export async function preparePaymentMethodSheet(_options: {
  primaryColor: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  return {
    ok: false,
    error:
      "L’ajout d’une carte est disponible dans l’application iOS ou Android.",
  };
}

export async function presentPaymentMethodSheet(): Promise<
  | { status: "succeeded" }
  | { status: "cancelled" }
  | { status: "failed"; error: string }
> {
  return {
    status: "failed",
    error:
      "L’ajout d’une carte est disponible dans l’application iOS ou Android.",
  };
}
