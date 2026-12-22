"use client";

import { ErrorState } from "@/components/shared/error-state";

export default function CollectionError({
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
      title="Impossible de charger votre collection"
      description="Une erreur inattendue est survenue. Réessayez dans quelques instants."
    />
  );
}
