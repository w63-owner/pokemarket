"use client";

import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function formatCollectionAmount(
  value: number | null | undefined,
  hideAmounts: boolean,
): string {
  if (hideAmounts) return "••••";
  if (value == null) return "—";
  return formatPrice(value);
}

export function CollectionAmount({
  value,
  hideAmounts,
  className,
  unavailableLabel = "Sans cote",
}: {
  value: number | null | undefined;
  hideAmounts: boolean;
  className?: string;
  unavailableLabel?: string;
}) {
  if (value == null && !hideAmounts) {
    return (
      <span className={cn("text-muted-foreground", className)}>
        {unavailableLabel}
      </span>
    );
  }

  return (
    <span className={cn("text-foreground tabular-nums", className)}>
      {formatCollectionAmount(value, hideAmounts)}
    </span>
  );
}
