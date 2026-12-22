"use client";

import { ErrorState } from "@/components/shared/error-state";

export default function CollectionCardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      error={error}
      reset={reset}
      title="Impossible de charger cette carte"
      description="Une erreur inattendue est survenue. Réessayez dans quelques instants."
    />
  );
}
