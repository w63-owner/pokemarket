"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COLLECTION_QUANTITY_MAX } from "@deckdealr/shared";

export function CollectionStepper({
  quantity,
  onChange,
  disabled,
}: {
  quantity: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={disabled || quantity <= 0}
        aria-label="Diminuer la quantité"
        onClick={() => onChange(quantity - 1)}
      >
        <Minus className="size-3.5" />
      </Button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums">
        {quantity}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={disabled || quantity >= COLLECTION_QUANTITY_MAX}
        aria-label="Augmenter la quantité"
        onClick={() => onChange(quantity + 1)}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}
