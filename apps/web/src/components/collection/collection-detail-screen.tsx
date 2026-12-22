"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Tag } from "lucide-react";
import type { CardmarketVariant, CollectionItemDto } from "@deckdealr/shared";
import { MobileHeader } from "@/components/layout/mobile-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ConditionBadge } from "@/components/shared/condition-badge";
import { ErrorState } from "@/components/shared/error-state";
import {
  useCollectionGroup,
  useDeleteCollectionItem,
  useHideCollectionAmounts,
} from "@/hooks/use-collection";
import { sellCollectionHref } from "@/lib/collection-client";
import { CollectionAmount } from "./collection-amount";
import { CollectionCardImage } from "./collection-card-image";
import { CollectionEditSheet } from "./collection-edit-sheet";
import { CollectionVariation } from "./collection-variation";

function parseVariant(value: string | null): CardmarketVariant {
  return value === "holo" ? "holo" : "normal";
}

export function CollectionDetailScreen({
  cardKey,
  variantParam,
}: {
  cardKey: string;
  variantParam: string | null;
}) {
  const variant = parseVariant(variantParam);
  const { hideAmounts } = useHideCollectionAmounts();
  const groupQuery = useCollectionGroup(cardKey, variant);
  const deleteItem = useDeleteCollectionItem();
  const [editing, setEditing] = useState<CollectionItemDto | null>(null);

  const group = groupQuery.data;
  const title =
    group?.card?.name ?? group?.items[0]?.unidentified_label ?? "Carte";

  const sellable = useMemo(
    () =>
      group?.items.find(
        (item) => item.status === "owned" && item.card_key && item.condition,
      ) ?? group?.items.find((item) => item.status === "owned"),
    [group],
  );

  return (
    <>
      <MobileHeader title={title} fallbackUrl="/profile/collection" />
      <div className="mx-auto max-w-lg px-4 py-4 pb-24 lg:max-w-3xl">
        {groupQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="mx-auto aspect-[5/7] w-40 rounded-xl" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : groupQuery.isError || !group ? (
          <ErrorState
            error={
              groupQuery.error instanceof Error
                ? groupQuery.error
                : new Error("Carte introuvable.")
            }
            reset={() => void groupQuery.refetch()}
            title="Impossible de charger cette carte"
            description="Elle n’est peut-être plus dans votre collection."
          />
        ) : (
          <div className="space-y-5">
            <div className="flex gap-4">
              <CollectionCardImage
                src={group.card?.image_url}
                alt={title}
                className="w-28"
                sizes="112px"
              />
              <div className="min-w-0 flex-1">
                <h1 className="font-heading text-xl font-bold">{title}</h1>
                <p className="text-muted-foreground mt-1 text-sm">
                  {[
                    group.card?.set_name,
                    group.card?.local_id && group.card.set_official_count
                      ? `${group.card.local_id}/${group.card.set_official_count}`
                      : group.card?.local_id,
                    group.variant === "holo" ? "Holo" : "Normale",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="mt-2">
                  <CollectionAmount
                    value={group.line_value}
                    hideAmounts={hideAmounts}
                    className="font-heading text-2xl font-bold"
                  />
                </div>
                {group.trend_30d_percent != null && (
                  <CollectionVariation
                    amount={null}
                    percent={group.trend_30d_percent}
                    hideAmounts={false}
                    periodLabel="30 j"
                    className="mt-1"
                  />
                )}
              </div>
            </div>

            {sellable && (
              <Button
                className="w-full"
                render={<Link href={sellCollectionHref(sellable)} />}
              >
                <Tag className="size-4" />
                Mettre en vente
              </Button>
            )}

            <section className="space-y-2">
              <h2 className="font-heading text-sm font-semibold">
                Exemplaires ({group.quantity})
              </h2>
              {group.items.map((item) => (
                <article
                  key={item.id}
                  className="bg-card ring-foreground/10 space-y-2 rounded-xl p-3 ring-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.condition && (
                        <ConditionBadge condition={item.condition} />
                      )}
                      {item.is_graded && (
                        <Badge variant="outline">
                          {item.grading_company} {item.grade_note}
                        </Badge>
                      )}
                      {item.status === "listed" && (
                        <Badge variant="secondary">En vente</Badge>
                      )}
                      <span className="text-muted-foreground text-xs">
                        ×{item.quantity}
                      </span>
                    </div>
                    <CollectionAmount
                      value={item.line_value}
                      hideAmounts={hideAmounts}
                      className="text-sm font-semibold"
                    />
                  </div>
                  {item.purchase_price != null && (
                    <p className="text-muted-foreground text-xs">
                      Achat :{" "}
                      <CollectionAmount
                        value={item.purchase_price}
                        hideAmounts={hideAmounts}
                      />
                    </p>
                  )}
                  {item.note && (
                    <p className="text-muted-foreground text-xs">{item.note}</p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditing(item)}
                    >
                      <Pencil className="size-3.5" />
                      Modifier
                    </Button>
                    {item.status === "owned" && item.card_key && (
                      <Button
                        variant="ghost"
                        size="sm"
                        render={<Link href={sellCollectionHref(item)} />}
                      >
                        Vendre
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive-text ml-auto"
                      onClick={() => deleteItem.mutate(item.id)}
                    >
                      Retirer
                    </Button>
                  </div>
                </article>
              ))}
            </section>
          </div>
        )}
      </div>

      <CollectionEditSheet
        item={editing}
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      />
    </>
  );
}
