"use client";

import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, List, Plus, ScanLine } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { Library } from "lucide-react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import {
  useCollectionList,
  useHideCollectionAmounts,
} from "@/hooks/use-collection";
import type { CollectionListFilters } from "@/lib/collection-client";
import { CollectionAddSheet } from "./collection-add-sheet";
import { CollectionChart } from "./collection-chart";
import { CollectionFilters } from "./collection-filters";
import { CollectionGroups } from "./collection-groups";
import { CollectionKpis } from "./collection-kpis";
import { CollectionPreferencesMenu } from "./collection-preferences-menu";
import { CollectionSkeleton } from "./collection-skeleton";
import { CollectionValueHeader } from "./collection-value-header";
import { useDebounce } from "@/hooks/use-debounce";

export function CollectionScreen() {
  const { hideAmounts, toggleHideAmounts } = useHideCollectionAmounts();
  const [view, setView] = useState<"list" | "grid">("list");
  const [filters, setFilters] = useState<CollectionListFilters>({
    sort: "value",
  });
  const debouncedQuery = useDebounce(filters.q ?? "", 250);
  const queryFilters = useMemo(
    () => ({ ...filters, q: debouncedQuery || undefined }),
    [filters, debouncedQuery],
  );

  const list = useCollectionList(queryFilters);
  const [addOpen, setAddOpen] = useState(false);
  const [addTab, setAddTab] = useState<"search" | "scan" | "sets">("search");
  const { ref: sentinelRef, inView } = useInView({
    threshold: 0,
    rootMargin: "200px",
  });

  useEffect(() => {
    if (inView && list.hasNextPage && !list.isFetchingNextPage) {
      void list.fetchNextPage();
    }
  }, [inView, list]);

  const groups = list.data?.pages.flatMap((page) => page.groups) ?? [];
  const totals = list.data?.pages[0]?.totals;
  const hasFilters = Boolean(
    queryFilters.q ||
    queryFilters.condition ||
    queryFilters.graded ||
    queryFilters.unpriced ||
    queryFilters.unidentified ||
    queryFilters.set,
  );
  const isEmptyCollection =
    !list.isLoading &&
    !list.isError &&
    (totals?.copy_count ?? 0) === 0 &&
    (totals?.unidentified_count ?? 0) === 0 &&
    !hasFilters;

  function openAdd(tab: "search" | "scan" | "sets") {
    setAddTab(tab);
    setAddOpen(true);
  }

  return (
    <>
      <MobileHeader
        title="Ma collection"
        fallbackUrl="/profile"
        rightAction={<CollectionPreferencesMenu />}
      />

      <div className="mx-auto max-w-lg px-4 pt-4 pb-28 lg:max-w-3xl lg:pb-10">
        <div className="mb-4 hidden items-center justify-between lg:flex">
          <h1 className="font-heading text-2xl font-bold">Ma collection</h1>
          <CollectionPreferencesMenu />
        </div>

        {list.isLoading ? (
          <CollectionSkeleton />
        ) : list.isError ? (
          <ErrorState
            error={
              list.error instanceof Error
                ? list.error
                : new Error("Impossible de charger votre collection.")
            }
            reset={() => void list.refetch()}
            title="Impossible de charger votre collection"
            description="Vérifiez votre connexion, puis réessayez."
          />
        ) : isEmptyCollection ? (
          <EmptyState
            icon={<Library className="size-8" />}
            title="Votre collection est vide"
            description="Ajoutez vos cartes pour suivre leur valeur estimée au fil du temps."
            action={{
              label: "Scanner",
              onClick: () => openAdd("scan"),
            }}
            secondaryAction={{
              label: "Rechercher",
              onClick: () => openAdd("search"),
            }}
          />
        ) : (
          <div className="space-y-4">
            {totals && (
              <CollectionValueHeader
                totals={totals}
                hideAmounts={hideAmounts}
                onToggleHide={toggleHideAmounts}
              />
            )}
            <CollectionChart hideAmounts={hideAmounts} />
            {totals && (
              <CollectionKpis totals={totals} hideAmounts={hideAmounts} />
            )}

            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs">
                {totals?.group_count ?? groups.length} carte
                {(totals?.group_count ?? groups.length) > 1 ? "s" : ""}
              </p>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="icon-sm"
                  variant={view === "list" ? "secondary" : "ghost"}
                  aria-label="Affichage liste"
                  aria-pressed={view === "list"}
                  onClick={() => setView("list")}
                >
                  <List className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant={view === "grid" ? "secondary" : "ghost"}
                  aria-label="Affichage grille"
                  aria-pressed={view === "grid"}
                  onClick={() => setView("grid")}
                >
                  <LayoutGrid className="size-4" />
                </Button>
              </div>
            </div>

            <CollectionFilters filters={filters} onChange={setFilters} />

            {groups.length === 0 ? (
              <EmptyState
                icon={<ScanLine className="size-8" />}
                title="Aucun résultat"
                description="Aucune carte de votre collection ne correspond à ces filtres."
                action={{
                  label: "Réinitialiser",
                  onClick: () => setFilters({ sort: "value" }),
                }}
                className="py-12"
              />
            ) : (
              <CollectionGroups
                groups={groups}
                view={view}
                hideAmounts={hideAmounts}
              />
            )}

            <div ref={sentinelRef} className="h-8" />
          </div>
        )}
      </div>

      <Button
        type="button"
        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 rounded-full px-4 shadow-lg lg:bottom-6"
        onClick={() => openAdd("search")}
      >
        <Plus className="size-4" />
        Ajouter
      </Button>

      <CollectionAddSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        initialTab={addTab}
      />
    </>
  );
}
