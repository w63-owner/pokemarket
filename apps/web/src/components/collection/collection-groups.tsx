"use client";

import Link from "next/link";
import type { CollectionGroupDto } from "@deckdealr/shared";
import { Badge } from "@/components/ui/badge";
import { ConditionBadge } from "@/components/shared/condition-badge";
import { collectionGroupHref } from "@/lib/collection-client";
import { CollectionAmount } from "./collection-amount";
import { CollectionCardImage } from "./collection-card-image";
import { CollectionVariation } from "./collection-variation";

function groupTitle(group: CollectionGroupDto) {
  return (
    group.card?.name ??
    group.items[0]?.unidentified_label ??
    "Carte à identifier"
  );
}

function groupSubtitle(group: CollectionGroupDto) {
  const setName = group.card?.set_name;
  const localId = group.card?.local_id;
  const count = group.card?.set_official_count;
  const number = localId && count ? `${localId}/${count}` : (localId ?? null);
  return [setName, number, group.variant === "holo" ? "Holo" : "Normale"]
    .filter(Boolean)
    .join(" · ");
}

export function CollectionGroups({
  groups,
  view,
  hideAmounts,
}: {
  groups: CollectionGroupDto[];
  view: "list" | "grid";
  hideAmounts: boolean;
}) {
  if (view === "grid") {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {groups.map((group) => (
          <Link
            key={`${group.group_key}-${group.variant}`}
            href={collectionGroupHref(group)}
            className="bg-card hover:bg-muted/40 ring-foreground/10 rounded-xl p-2 ring-1 transition-colors"
          >
            <CollectionCardImage
              src={group.card?.image_url}
              alt={groupTitle(group)}
              className="w-full"
              sizes="(max-width: 640px) 45vw, 180px"
            />
            <p className="mt-2 truncate text-sm font-semibold">
              {groupTitle(group)}
            </p>
            <p className="text-muted-foreground truncate text-xs">
              {groupSubtitle(group)}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <CollectionAmount
                value={group.line_value}
                hideAmounts={hideAmounts}
                className="text-sm font-semibold"
              />
              <span className="text-muted-foreground text-xs">
                ×{group.quantity}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {groups.map((group) => (
        <Link
          key={`${group.group_key}-${group.variant}`}
          href={collectionGroupHref(group)}
          className="bg-card hover:bg-muted/40 ring-foreground/10 flex items-center gap-3 rounded-xl p-2.5 ring-1 transition-colors"
        >
          <CollectionCardImage
            src={group.card?.image_url}
            alt={groupTitle(group)}
            className="w-14"
            sizes="56px"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate text-sm font-semibold">
                {groupTitle(group)}
              </p>
              <CollectionAmount
                value={group.line_value}
                hideAmounts={hideAmounts}
                className="shrink-0 text-sm font-semibold"
              />
            </div>
            <p className="text-muted-foreground truncate text-xs">
              {groupSubtitle(group)}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground text-xs">
                {group.quantity} exemplaire{group.quantity > 1 ? "s" : ""}
              </span>
              {group.conditions.slice(0, 2).map((condition) => (
                <ConditionBadge key={condition} condition={condition} />
              ))}
              {group.is_graded && <Badge variant="outline">Gradée</Badge>}
              {group.listed && <Badge variant="secondary">En vente</Badge>}
              {group.unidentified && (
                <Badge variant="outline">À identifier</Badge>
              )}
              {group.trend_30d_percent != null && (
                <CollectionVariation
                  amount={null}
                  percent={group.trend_30d_percent}
                  hideAmounts={false}
                  periodLabel="30 j"
                  className="text-xs"
                />
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
