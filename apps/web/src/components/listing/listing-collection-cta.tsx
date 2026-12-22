"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Layers } from "lucide-react";
import { queryKeys, type CardmarketVariant } from "@deckdealr/shared";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CollectionAddControl } from "@/components/listing/collection-add-control";
import { fetchCollectionOwnership } from "@/components/listing/collection-api";

type ListingCollectionCtaProps = {
  cardKey: string;
  variant: CardmarketVariant;
  condition: string | null;
  isGraded: boolean;
  gradingCompany: string | null;
  gradeNote: number | null;
};

export function ListingCollectionCta({
  cardKey,
  variant,
  condition,
  isGraded,
  gradingCompany,
  gradeNote,
}: ListingCollectionCtaProps) {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.collection.ownership(cardKey, variant),
    queryFn: () => fetchCollectionOwnership(cardKey, variant),
    staleTime: 30_000,
  });

  if (isLoading) {
    return <Skeleton className="h-16 w-full rounded-xl" />;
  }

  const collectionHref = `/profile/collection/${encodeURIComponent(cardKey)}?variant=${variant}`;
  const owned = Boolean(data?.owned && data.quantity > 0);

  if (owned) {
    const quantity = data?.quantity ?? 1;
    return (
      <Link
        href={collectionHref}
        className="hover:border-primary/40 flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary rounded-full p-2">
            <Layers className="size-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium">Dans votre collection</p>
            <p className="text-muted-foreground text-xs">
              {quantity === 1 ? "1 exemplaire" : `${quantity} exemplaires`}
            </p>
          </div>
        </div>
        <Badge variant="secondary">
          {quantity === 1 ? "Possédée" : `×${quantity}`}
        </Badge>
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">Vous avez cette carte ?</p>
        <p className="text-muted-foreground mt-0.5 text-xs">
          Ajoutez-la à votre collection pour en suivre la valeur.
        </p>
      </div>
      <CollectionAddControl
        cardKey={cardKey}
        variant={variant}
        condition={condition}
        isGraded={isGraded}
        gradingCompany={gradingCompany}
        gradeNote={gradeNote}
        source="search"
        className="sm:shrink-0"
      />
    </div>
  );
}
