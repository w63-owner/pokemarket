"use client";

import Link from "next/link";
import { ChevronRight, Layers } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/utils";
import {
  useCollectionSummary,
  useHideCollectionAmounts,
} from "@/hooks/use-collection";

function formatChangePercent(value: number): string {
  const formatted = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  }).format(value);
  return `${formatted} %`;
}

export function CollectionSummaryCard() {
  const { hideAmounts } = useHideCollectionAmounts();
  const { data, isLoading, isError, refetch } = useCollectionSummary();

  if (isLoading) {
    return <Skeleton className="h-28 w-full rounded-xl" />;
  }

  const hasCollection = Boolean(data?.has_collection);
  const totals = data?.totals;

  if (!hasCollection) {
    return (
      <div className="bg-card rounded-xl border p-4">
        <div className="flex items-start gap-3">
          <div className="bg-primary/10 text-primary rounded-full p-2">
            <Layers className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Suivez la valeur de vos cartes</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Ajoutez vos exemplaires pour suivre leur cote, même hors vente.
            </p>
            <Button
              className="mt-3"
              size="sm"
              render={<Link href="/profile/collection" />}
            >
              Commencer
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const valueLabel = hideAmounts
    ? "••••"
    : formatPrice(totals?.estimated_value ?? 0);
  const copies = totals?.copy_count ?? 0;
  const changeAmount = totals?.change_7d_amount;
  const changePercent = totals?.change_7d_percent;

  return (
    <Link
      href="/profile/collection"
      className="bg-card hover:border-primary/40 block rounded-xl border p-4 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="bg-primary/10 text-primary rounded-full p-2">
            <Layers className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Ma collection
            </p>
            <p className="font-heading mt-1 text-2xl font-bold tracking-tight">
              {valueLabel}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {copies === 1 ? "1 exemplaire" : `${copies} exemplaires`}
              {isError ? " · résumé indisponible" : ""}
            </p>
            {!hideAmounts && changeAmount != null && changePercent != null && (
              <p className="text-muted-foreground mt-1 text-xs">
                7 jours : {changeAmount > 0 ? "+" : ""}
                {formatPrice(changeAmount)} (
                {formatChangePercent(changePercent)})
              </p>
            )}
          </div>
        </div>
        <ChevronRight className="text-muted-foreground mt-1 size-4 shrink-0" />
      </div>
      {isError && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={(event) => {
            event.preventDefault();
            void refetch();
          }}
        >
          Réessayer
        </Button>
      )}
    </Link>
  );
}
