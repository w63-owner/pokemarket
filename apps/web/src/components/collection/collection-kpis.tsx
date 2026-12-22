"use client";

import { Copy, Sparkles, TrendingUp, Wallet } from "lucide-react";
import type { CollectionTotalsDto } from "@deckdealr/shared";
import { CollectionAmount } from "./collection-amount";
import { formatSignedPercent } from "./collection-variation";

export function CollectionKpis({
  totals,
  hideAmounts,
}: {
  totals: CollectionTotalsDto;
  hideAmounts: boolean;
}) {
  const chips = [
    {
      icon: Copy,
      label: "Exemplaires",
      value: String(totals.copy_count),
    },
    {
      icon: Wallet,
      label: "Payé",
      value: (
        <CollectionAmount
          value={totals.paid_total}
          hideAmounts={hideAmounts}
          unavailableLabel="—"
        />
      ),
    },
    {
      icon: TrendingUp,
      label: "Plus-value",
      value: (
        <CollectionAmount
          value={totals.estimated_gain}
          hideAmounts={hideAmounts}
          unavailableLabel="—"
        />
      ),
    },
    {
      icon: Sparkles,
      label: "Sans cote",
      value: String(totals.unpriced_count),
    },
  ];

  return (
    <div className="flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {chips.map((chip) => (
        <div
          key={chip.label}
          className="bg-muted/60 min-w-[7.5rem] shrink-0 rounded-xl px-3 py-2"
        >
          <p className="text-muted-foreground flex items-center gap-1 text-[11px] font-medium">
            <chip.icon className="size-3.5" aria-hidden="true" />
            {chip.label}
          </p>
          <p className="text-foreground mt-1 text-sm font-semibold">
            {chip.value}
          </p>
        </div>
      ))}
      {totals.most_valuable?.card?.name && (
        <div className="bg-muted/60 min-w-[9rem] shrink-0 rounded-xl px-3 py-2">
          <p className="text-muted-foreground text-[11px] font-medium">
            Plus valorisée
          </p>
          <p className="mt-1 truncate text-sm font-semibold">
            {totals.most_valuable.card.name}
          </p>
          {totals.most_valuable.trend_30d_percent != null && (
            <p className="text-muted-foreground text-[11px]">
              {formatSignedPercent(totals.most_valuable.trend_30d_percent)} / 30
              j
            </p>
          )}
        </div>
      )}
    </div>
  );
}
