"use client";

import { Eye, EyeOff } from "lucide-react";
import type { CollectionTotalsDto } from "@deckdealr/shared";
import { Button } from "@/components/ui/button";
import { CollectionAmount } from "./collection-amount";
import { CollectionVariation } from "./collection-variation";

export function CollectionValueHeader({
  totals,
  hideAmounts,
  onToggleHide,
}: {
  totals: CollectionTotalsDto;
  hideAmounts: boolean;
  onToggleHide: () => void;
}) {
  return (
    <section className="bg-card ring-foreground/10 rounded-xl p-4 ring-1">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-xs font-medium">
            Valeur estimée
          </p>
          <CollectionAmount
            value={totals.estimated_value}
            hideAmounts={hideAmounts}
            className="font-heading mt-1 block text-3xl font-bold"
            unavailableLabel="—"
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={
            hideAmounts ? "Afficher les montants" : "Masquer les montants"
          }
          onClick={onToggleHide}
        >
          {hideAmounts ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </Button>
      </div>
      <div className="mt-2">
        <CollectionVariation
          amount={totals.change_7d_amount}
          percent={totals.change_7d_percent}
          hideAmounts={hideAmounts}
        />
      </div>
      {totals.quote_date && (
        <p className="text-muted-foreground mt-2 text-xs">
          Cotes au{" "}
          {new Intl.DateTimeFormat("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(new Date(totals.quote_date))}
        </p>
      )}
    </section>
  );
}
