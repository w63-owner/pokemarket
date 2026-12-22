"use client";

import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCollectionAmount } from "./collection-amount";

export function CollectionVariation({
  amount,
  percent,
  hideAmounts,
  periodLabel = "7 j",
  className,
}: {
  amount: number | null;
  percent: number | null;
  hideAmounts: boolean;
  periodLabel?: string;
  className?: string;
}) {
  if (amount == null && percent == null) {
    return (
      <p className={cn("text-muted-foreground text-xs", className)}>
        Variation {periodLabel} indisponible
      </p>
    );
  }

  const signed = amount ?? percent ?? 0;
  const isUp = signed > 0;
  const isDown = signed < 0;
  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
  const tone = isUp
    ? "text-success-text"
    : isDown
      ? "text-destructive-text"
      : "text-muted-foreground";

  const amountLabel =
    amount == null
      ? null
      : `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${formatCollectionAmount(Math.abs(amount), hideAmounts)}`;
  const percentLabel =
    percent == null
      ? null
      : `${percent > 0 ? "+" : percent < 0 ? "−" : ""}${Math.abs(percent).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

  return (
    <p
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium",
        tone,
        className,
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span>
        {[amountLabel, percentLabel].filter(Boolean).join(" · ")}
        <span className="text-muted-foreground ml-1 font-normal">
          sur {periodLabel}
        </span>
      </span>
    </p>
  );
}

export function formatSignedPercent(value: number | null): string | null {
  if (value == null) return null;
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}
