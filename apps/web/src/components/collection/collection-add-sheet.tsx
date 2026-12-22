"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ChevronLeft, Plus, ScanLine, Search } from "lucide-react";
import { toast } from "sonner";
import type {
  CardmarketVariant,
  CollectionSearchHit,
  CollectionSetCard,
  CollectionSource,
  OcrCandidate,
} from "@deckdealr/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OcrResults } from "@/components/sell/ocr-results";
import { useDebounce } from "@/hooks/use-debounce";
import {
  useAddCollectionItem,
  useCollectionSearch,
  useCollectionSet,
  useCollectionSets,
  usePatchCollectionItem,
} from "@/hooks/use-collection";
import {
  analyzeCollectionScan,
  removeCollectionScanImage,
  uploadCollectionScanImage,
} from "@/lib/collection-client";
import { CollectionAmount } from "./collection-amount";
import { CollectionCardImage } from "./collection-card-image";
import { CollectionStepper } from "./collection-stepper";

type AddedCopy = {
  itemId: string;
  quantity: number;
};

function defaultVariant(
  available: CardmarketVariant[] | undefined,
): CardmarketVariant {
  if (available?.includes("holo") && !available.includes("normal"))
    return "holo";
  return available?.[0] ?? "normal";
}

function quoteFor(hit: CollectionSearchHit, variant: CardmarketVariant) {
  return variant === "holo" ? hit.quote_holo : hit.quote_normal;
}

export function CollectionAddSheet({
  open,
  onOpenChange,
  initialTab = "search",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: "search" | "scan" | "sets";
}) {
  const [tabOverride, setTabOverride] = useState<
    "search" | "scan" | "sets" | null
  >(null);
  const tab = tabOverride ?? initialTab;
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 250);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, AddedCopy>>({});
  const [ocrLoading, setOcrLoading] = useState(false);
  const [candidates, setCandidates] = useState<OcrCandidate[]>([]);
  const [ocrRan, setOcrRan] = useState(false);
  const [selectedCardKey, setSelectedCardKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scanPathRef = useRef<string | null>(null);

  const search = useCollectionSearch(debouncedQuery);
  const sets = useCollectionSets();
  const setDetail = useCollectionSet(selectedSetId);
  const addItem = useAddCollectionItem();
  const patchItem = usePatchCollectionItem();

  useEffect(() => {
    return () => {
      if (scanPathRef.current) {
        void removeCollectionScanImage(scanPathRef.current);
      }
    };
  }, []);

  const addKey = (cardKey: string, variant: CardmarketVariant) =>
    `${cardKey}:${variant}`;

  async function handleAdd(input: {
    cardKey: string;
    variant: CardmarketVariant;
    source: CollectionSource;
  }) {
    const key = addKey(input.cardKey, input.variant);
    try {
      const result = await addItem.mutateAsync({
        card_key: input.cardKey,
        variant: input.variant,
        condition: "NEAR_MINT",
        is_graded: false,
        quantity: 1,
        source: input.source,
      });
      setAdded((previous) => ({
        ...previous,
        [key]: {
          itemId: result.item.id,
          quantity: result.item.quantity,
        },
      }));
    } catch {
      // Toast handled by the mutation.
    }
  }

  async function handleQuantity(key: string, next: number) {
    const current = added[key];
    if (!current) return;
    if (next < 1) {
      setAdded((previous) => {
        const copy = { ...previous };
        delete copy[key];
        return copy;
      });
    } else {
      setAdded((previous) => ({
        ...previous,
        [key]: { ...current, quantity: next },
      }));
    }

    try {
      await patchItem.mutateAsync({
        id: current.itemId,
        patch: { quantity: Math.max(0, next) },
      });
    } catch {
      setAdded((previous) => ({ ...previous, [key]: current }));
    }
  }

  async function handleScanFile(file: File) {
    setOcrLoading(true);
    setOcrRan(true);
    setCandidates([]);
    setSelectedCardKey(null);

    try {
      if (scanPathRef.current) {
        await removeCollectionScanImage(scanPathRef.current);
        scanPathRef.current = null;
      }
      const uploaded = await uploadCollectionScanImage(file);
      scanPathRef.current = uploaded.storagePath;
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 55_000);
      try {
        const data = await analyzeCollectionScan(
          uploaded.publicUrl,
          controller.signal,
        );
        setCandidates(data.candidates);
      } finally {
        window.clearTimeout(timeoutId);
      }
    } catch (error) {
      const aborted =
        error instanceof DOMException && error.name === "AbortError";
      toast.error(
        aborted
          ? "L’analyse a pris trop de temps. Réessayez avec une image plus petite."
          : error instanceof Error
            ? error.message
            : "Erreur lors du scan",
      );
      setOcrRan(false);
    } finally {
      setOcrLoading(false);
    }
  }

  function renderAddControl(
    cardKey: string,
    variant: CardmarketVariant,
    source: CollectionSource,
  ) {
    const key = addKey(cardKey, variant);
    const copy = added[key];
    if (copy) {
      return (
        <CollectionStepper
          quantity={copy.quantity}
          disabled={patchItem.isPending}
          onChange={(next) => void handleQuantity(key, next)}
        />
      );
    }
    return (
      <Button
        type="button"
        size="icon-sm"
        aria-label="Ajouter à votre collection"
        disabled={addItem.isPending}
        onClick={() => void handleAdd({ cardKey, variant, source })}
      >
        <Plus className="size-4" />
      </Button>
    );
  }

  function VariantToggle({
    available,
    value,
    onChange,
  }: {
    available: CardmarketVariant[];
    value: CardmarketVariant;
    onChange: (variant: CardmarketVariant) => void;
  }) {
    if (available.length < 2) return null;
    return (
      <div className="mt-1 flex gap-1">
        {available.map((variant) => (
          <Button
            key={variant}
            type="button"
            size="xs"
            variant={value === variant ? "secondary" : "ghost"}
            onClick={() => onChange(variant)}
          >
            {variant === "holo" ? "Holo" : "Normale"}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setTabOverride(null);
        onOpenChange(next);
      }}
    >
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] gap-0 overflow-hidden rounded-t-2xl p-0"
      >
        <SheetHeader className="border-b">
          <SheetTitle>Ajouter des cartes</SheetTitle>
          <SheetDescription>
            Recherchez, scannez ou parcourez une extension. Vous pouvez
            continuer à ajouter sans quitter cet écran.
          </SheetDescription>
        </SheetHeader>

        <div className="overflow-y-auto px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (value === "search" || value === "scan" || value === "sets") {
                setTabOverride(value);
              }
            }}
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="search">
                <Search className="size-3.5" />
                Rechercher
              </TabsTrigger>
              <TabsTrigger value="scan">
                <ScanLine className="size-3.5" />
                Scanner
              </TabsTrigger>
              <TabsTrigger value="sets">Extensions</TabsTrigger>
            </TabsList>

            <TabsContent value="search" className="mt-3 space-y-3">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nom, extension ou numéro…"
                autoFocus
              />
              {debouncedQuery.trim().length < 2 ? (
                <p className="text-muted-foreground py-8 text-center text-sm">
                  Saisissez au moins 2 caractères.
                </p>
              ) : search.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-20 rounded-xl" />
                  <Skeleton className="h-20 rounded-xl" />
                </div>
              ) : search.isError ? (
                <div className="space-y-2 py-6 text-center">
                  <p className="text-muted-foreground text-sm">
                    La recherche est indisponible.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void search.refetch()}
                  >
                    Réessayer
                  </Button>
                </div>
              ) : (search.data?.results.length ?? 0) === 0 ? (
                <p className="text-muted-foreground py-8 text-center text-sm">
                  Aucune carte française ne correspond à cette recherche.
                </p>
              ) : (
                <ul className="space-y-2">
                  {search.data?.results.map((hit) => (
                    <SearchHitRow
                      key={hit.card_key}
                      hit={hit}
                      renderAddControl={renderAddControl}
                      VariantToggle={VariantToggle}
                    />
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="scan" className="mt-3 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void handleScanFile(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="size-4" />
                Photographier une carte
              </Button>
              {ocrRan && (
                <OcrResults
                  candidates={candidates}
                  isLoading={ocrLoading}
                  selectedCardKey={selectedCardKey}
                  onSelect={(cardKey) => {
                    setSelectedCardKey(cardKey);
                    if (cardKey) {
                      void handleAdd({
                        cardKey,
                        variant: "normal",
                        source: "scan",
                      });
                    }
                  }}
                />
              )}
              {selectedCardKey &&
                renderAddControl(selectedCardKey, "normal", "scan")}
              {ocrRan && !ocrLoading && candidates.length === 0 && (
                <p className="text-muted-foreground text-sm">
                  Aucune carte identifiée. Essayez une photo plus nette ou
                  utilisez la recherche.
                </p>
              )}
            </TabsContent>

            <TabsContent value="sets" className="mt-3 space-y-3">
              {selectedSetId ? (
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedSetId(null)}
                  >
                    <ChevronLeft className="size-4" />
                    Toutes les extensions
                  </Button>
                  {setDetail.isLoading ? (
                    <Skeleton className="h-40 rounded-xl" />
                  ) : setDetail.isError || !setDetail.data ? (
                    <p className="text-muted-foreground text-sm">
                      Impossible de charger cette extension.
                    </p>
                  ) : (
                    <>
                      <div>
                        <p className="font-heading font-semibold">
                          {setDetail.data.set.name}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {setDetail.data.set.owned_count} /{" "}
                          {setDetail.data.set.official_count ??
                            setDetail.data.cards.length}{" "}
                          cartes
                        </p>
                      </div>
                      <ul className="space-y-2">
                        {setDetail.data.cards.map((card) => (
                          <SetCardRow
                            key={card.card_key}
                            card={card}
                            renderAddControl={renderAddControl}
                            VariantToggle={VariantToggle}
                          />
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ) : sets.isLoading ? (
                <Skeleton className="h-40 rounded-xl" />
              ) : sets.isError ? (
                <p className="text-muted-foreground text-sm">
                  Impossible de charger les extensions.
                </p>
              ) : (
                <div className="space-y-4">
                  {sets.data?.series.map((series) => (
                    <div key={series.id}>
                      <p className="text-muted-foreground mb-2 text-xs font-medium tracking-wide uppercase">
                        {series.name}
                      </p>
                      <ul className="space-y-1">
                        {series.sets.map((set) => (
                          <li key={set.id}>
                            <button
                              type="button"
                              className="hover:bg-muted flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left"
                              onClick={() => setSelectedSetId(set.id)}
                            >
                              <span className="text-sm font-medium">
                                {set.name}
                              </span>
                              <span className="text-muted-foreground text-xs">
                                {set.owned_count}/{set.official_count ?? "—"}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function SearchHitRow({
  hit,
  renderAddControl,
  VariantToggle,
}: {
  hit: CollectionSearchHit;
  renderAddControl: (
    cardKey: string,
    variant: CardmarketVariant,
    source: CollectionSource,
  ) => React.ReactNode;
  VariantToggle: (props: {
    available: CardmarketVariant[];
    value: CardmarketVariant;
    onChange: (variant: CardmarketVariant) => void;
  }) => React.ReactNode;
}) {
  const [variant, setVariant] = useState<CardmarketVariant>(
    defaultVariant(hit.available_variants),
  );

  return (
    <li className="flex items-center gap-3 rounded-xl border p-2.5">
      <CollectionCardImage
        src={hit.image_url}
        alt={hit.name}
        className="w-12"
        sizes="48px"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{hit.name}</p>
        <p className="text-muted-foreground truncate text-xs">
          {[hit.set_name, hit.local_id].filter(Boolean).join(" · ")}
        </p>
        <CollectionAmount
          value={quoteFor(hit, variant)}
          hideAmounts={false}
          className="text-xs"
        />
        <VariantToggle
          available={hit.available_variants}
          value={variant}
          onChange={setVariant}
        />
      </div>
      {hit.owned_quantity > 0 && (
        <span className="text-muted-foreground text-xs">
          ×{hit.owned_quantity}
        </span>
      )}
      {renderAddControl(hit.card_key, variant, "search")}
    </li>
  );
}

function SetCardRow({
  card,
  renderAddControl,
  VariantToggle,
}: {
  card: CollectionSetCard;
  renderAddControl: (
    cardKey: string,
    variant: CardmarketVariant,
    source: CollectionSource,
  ) => React.ReactNode;
  VariantToggle: (props: {
    available: CardmarketVariant[];
    value: CardmarketVariant;
    onChange: (variant: CardmarketVariant) => void;
  }) => React.ReactNode;
}) {
  const [variant, setVariant] = useState<CardmarketVariant>(
    defaultVariant(card.available_variants),
  );

  return (
    <li className="flex items-center gap-3 rounded-xl border p-2.5">
      <CollectionCardImage
        src={card.image_url}
        alt={card.name}
        className="w-12"
        sizes="48px"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {card.local_id ? `${card.local_id} · ` : ""}
          {card.name}
        </p>
        <VariantToggle
          available={card.available_variants}
          value={variant}
          onChange={setVariant}
        />
      </div>
      {card.owned_quantity > 0 && (
        <span className="text-muted-foreground text-xs">
          ×{card.owned_quantity}
        </span>
      )}
      {renderAddControl(card.card_key, variant, "set")}
    </li>
  );
}
