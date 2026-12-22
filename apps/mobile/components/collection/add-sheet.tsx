import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { ImageIcon, Layers, ScanLine, Search } from "lucide-react-native";
import {
  type CardmarketVariant,
  type CollectionSearchHit,
  type CollectionSetCard,
  type CollectionSetSummary,
  type OcrCandidate,
  type OcrParsed,
  type OcrResponse,
} from "@deckdealr/shared";
import {
  CameraCapture,
  type CapturedImage,
} from "@/components/sell/camera-capture";
import { OcrResults } from "@/components/sell/ocr-results";
import { Button, Input, Skeleton, Text, toast } from "@/components/ui";
import { Sheet, SheetScrollView } from "@/components/ui/sheet";
import { useDebounce } from "@/hooks/use-debounce";
import {
  getSessionCondition,
  useAddCollectionItem,
  useCollectionSearch,
  useCollectionSet,
  useCollectionSets,
  usePatchCollectionItem,
} from "@/hooks/use-collection";
import { ApiError } from "@/lib/api/client";
import { removeListingImage, uploadListingImage } from "@/lib/api/listings";
import { runOcrScan } from "@/lib/api/ocr";
import { haptic } from "@/lib/haptics";
import { usePendingFeedFiltersStore } from "@/lib/stores/pending-feed-filters";
import { useThemeColor } from "@/lib/theme-colors";
import {
  cardNumberLabel,
  formatCollectionAmount,
  pickDefaultVariant,
} from "./format";

type Mode = "home" | "search" | "scan" | "sets" | "set";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: Mode;
  initialQuery?: string;
};

export function CollectionAddSheet({
  open,
  onOpenChange,
  initialMode = "home",
  initialQuery = "",
}: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [query, setQuery] = useState(initialQuery);
  const [setId, setSetId] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanSlow, setScanSlow] = useState(false);
  const [candidates, setCandidates] = useState<OcrCandidate[]>([]);
  const [parsed, setParsed] = useState<OcrParsed | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);

  const addItem = useAddCollectionItem();
  const patchItem = usePatchCollectionItem();
  const muted = useThemeColor("mutedForeground");

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setQuery(initialQuery);
    setSetId(null);
    setCandidates([]);
    setParsed(null);
    setSelectedKey(null);
    setScanLoading(false);
    setScanSlow(false);
  }, [open, initialMode, initialQuery]);

  const debounced = useDebounce(query.trim(), 250);
  const search = useCollectionSearch(
    debounced,
    open && (mode === "search" || mode === "home"),
  );
  const sets = useCollectionSets(open && mode === "sets");
  const setDetail = useCollectionSet(mode === "set" ? setId : null);

  const addFromCatalog = useCallback(
    async (
      cardKey: string,
      variants: CardmarketVariant[],
      source: "search" | "set" | "scan",
    ) => {
      try {
        const result = await addItem.mutateAsync({
          card_key: cardKey,
          variant: pickDefaultVariant(variants),
          condition: getSessionCondition(),
          is_graded: false,
          quantity: 1,
          source,
        });
        toast.success(
          result.merged
            ? `Quantité : ${result.item.quantity}`
            : "Ajoutée à votre collection",
        );
      } catch (error) {
        toast.error("La carte n’a pas pu être ajoutée.", {
          description: error instanceof Error ? error.message : undefined,
          action: {
            label: "Réessayer",
            onPress: () => {
              void addFromCatalog(cardKey, variants, source);
            },
          },
        });
      }
    },
    [addItem],
  );

  const handleCapture = useCallback(async (img: CapturedImage) => {
    setCameraOpen(false);
    setMode("scan");
    setScanLoading(true);
    setScanSlow(false);
    setCandidates([]);
    const slowTimer = setTimeout(() => setScanSlow(true), 5000);
    let storagePath: string | null = null;
    try {
      const uploaded = await uploadListingImage({
        uri: img.uri,
        contentType: "image/jpeg",
      });
      storagePath = uploaded.storagePath;
      const data: OcrResponse = await runOcrScan(uploaded.publicUrl);
      setParsed(data.parsed);
      setCandidates(data.candidates);
      const top = data.candidates[0];
      const second = data.candidates[1];
      if (
        top &&
        top.confidence >= 80 &&
        (!second || top.confidence - second.confidence >= 15)
      ) {
        setSelectedKey(top.card_key);
      }
      if (data.candidates.length === 0) {
        setQuery(data.parsed.name ?? data.parsed.card_number ?? "");
        setMode("search");
        toast.info("Carte non reconnue. Vérifiez le nom ci-dessous.");
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        setQuotaHit(true);
        toast.warning(
          "Limite de scans atteinte pour aujourd’hui. La recherche reste disponible.",
        );
      } else {
        toast.error(
          "Posez la carte sur un fond uni, sans reflet.",
          error instanceof Error ? error.message : undefined,
        );
      }
    } finally {
      clearTimeout(slowTimer);
      setScanLoading(false);
      if (storagePath) void removeListingImage(storagePath);
    }
  }, []);

  const title =
    mode === "sets"
      ? "Par extension"
      : mode === "set"
        ? (setDetail.data?.set.name ?? "Extension")
        : mode === "scan"
          ? "Scanner une carte"
          : "Ajouter des cartes";

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange} snapPoints={["92%"]}>
        <View className="flex-1 gap-3 pb-4">
          <Text variant="h4">{title}</Text>

          {mode === "home" || mode === "search" ? (
            <Input
              value={query}
              onChangeText={(text) => {
                setQuery(text);
                if (text.trim().length >= 2) setMode("search");
              }}
              onFocus={() => setMode("search")}
              placeholder="Rechercher : nom, numéro…"
              autoCapitalize="words"
              autoCorrect={false}
              accessibilityLabel="Rechercher une carte"
            />
          ) : null}

          {mode === "home" ? (
            <View className="gap-3">
              <View className="flex-row gap-3">
                <Pressable
                  disabled={quotaHit}
                  onPress={() => {
                    setMode("scan");
                    setCameraOpen(true);
                  }}
                  className="flex-1 items-center gap-2 rounded-2xl border border-border bg-card p-4"
                  accessibilityRole="button"
                  accessibilityLabel="Scanner une carte"
                >
                  <ScanLine size={22} color={muted} />
                  <Text className="font-semibold">Scanner</Text>
                </Pressable>
                <Pressable
                  onPress={() => setMode("sets")}
                  className="flex-1 items-center gap-2 rounded-2xl border border-border bg-card p-4"
                  accessibilityRole="button"
                  accessibilityLabel="Ajouter par extension"
                >
                  <Layers size={22} color={muted} />
                  <Text className="font-semibold">Par extension</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {mode === "search" ? (
            <SearchResults
              query={query}
              loading={search.isLoading || debounced !== query.trim()}
              error={search.isError}
              results={search.data?.results ?? []}
              hidden={false}
              onAdd={(hit) =>
                void addFromCatalog(
                  hit.card_key,
                  hit.available_variants,
                  "search",
                )
              }
            />
          ) : null}

          {mode === "scan" ? (
            <SheetScrollView>
              {scanLoading ? (
                <View className="gap-2 py-4">
                  <Text variant="muted">
                    {scanSlow
                      ? "Analyse en cours…"
                      : "Analyse de la carte en cours…"}
                  </Text>
                  <Skeleton className="h-24 w-full rounded-2xl" />
                </View>
              ) : null}
              <OcrResults
                candidates={candidates}
                isLoading={scanLoading}
                selectedCardKey={selectedKey}
                onSelect={setSelectedKey}
              />
              {selectedKey && !scanLoading ? (
                <Button
                  className="mt-4"
                  onPress={() => {
                    const candidate = candidates.find(
                      (c) => c.card_key === selectedKey,
                    );
                    if (!candidate) return;
                    void addFromCatalog(
                      candidate.card_key,
                      ["normal", "holo"],
                      "scan",
                    );
                  }}
                >
                  Ajouter
                </Button>
              ) : null}
              <Pressable
                onPress={() => {
                  setMode("search");
                  setQuery(parsed?.name ?? query);
                }}
                className="mt-4 items-center py-2"
              >
                <Text className="font-semibold text-primary">
                  Rechercher manuellement
                </Text>
              </Pressable>
              <Button
                variant="outline"
                className="mt-2"
                disabled={quotaHit}
                onPress={() => setCameraOpen(true)}
              >
                Reprendre une photo
              </Button>
            </SheetScrollView>
          ) : null}

          {mode === "sets" ? (
            <SetsList
              loading={sets.isLoading}
              series={sets.data?.series ?? []}
              onSelect={(set) => {
                setSetId(set.id);
                setMode("set");
              }}
            />
          ) : null}

          {mode === "set" ? (
            <SetChecklist
              loading={setDetail.isLoading}
              data={setDetail.data}
              onToggle={async (card) => {
                haptic("tap");
                if (card.owned_quantity === 0) {
                  await addFromCatalog(
                    card.card_key,
                    card.available_variants,
                    "set",
                  );
                  return;
                }
                const itemId = card.item_ids[0];
                if (!itemId) return;
                await patchItem.mutateAsync({
                  id: itemId,
                  body: { quantity: card.owned_quantity + 1 },
                });
              }}
            />
          ) : null}

          {mode !== "home" ? (
            <Button
              variant="ghost"
              onPress={() => {
                if (mode === "set") {
                  setMode("sets");
                  return;
                }
                setMode("home");
              }}
            >
              Retour
            </Button>
          ) : null}
        </View>
      </Sheet>

      <CameraCapture
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(img) => {
          void handleCapture(img);
        }}
      />
    </>
  );
}

function SearchResults({
  query,
  loading,
  error,
  results,
  hidden,
  onAdd,
}: {
  query: string;
  loading: boolean;
  error: boolean;
  results: CollectionSearchHit[];
  hidden: boolean;
  onAdd: (hit: CollectionSearchHit) => void;
}) {
  const muted = useThemeColor("mutedForeground");
  if (query.trim().length < 2) {
    return (
      <View className="items-center gap-1 py-8">
        <Search size={20} color={muted} />
        <Text variant="muted">Saisissez au moins 2 caractères.</Text>
      </View>
    );
  }
  if (loading) {
    return (
      <View className="gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </View>
    );
  }
  if (error) {
    return (
      <Text variant="muted" className="py-6 text-center">
        Recherche indisponible. Vérifiez votre connexion puis réessayez.
      </Text>
    );
  }
  if (results.length === 0) {
    return (
      <Text variant="muted" className="py-6 text-center">
        Aucune carte trouvée.
      </Text>
    );
  }

  return (
    <View className="min-h-[280px] flex-1">
      <FlashList
        data={results}
        keyExtractor={(item) => item.card_key}
        renderItem={({ item }) => {
          const number = cardNumberLabel(
            item.local_id,
            item.set_official_count,
          );
          const quote = item.quote_normal ?? item.quote_holo;
          return (
            <View className="mb-2 flex-row items-center gap-3 rounded-2xl border border-border p-2">
              <View className="h-16 w-12 overflow-hidden rounded-lg bg-muted">
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="contain"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center">
                    <ImageIcon size={16} color={muted} />
                  </View>
                )}
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-semibold" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="caption" numberOfLines={1}>
                  {[item.set_name, number, item.language.toUpperCase()]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
                <Text variant="caption">
                  {quote != null
                    ? formatCollectionAmount(quote, hidden)
                    : "Cote indisponible"}
                  {item.owned_quantity > 0
                    ? ` · déjà ×${item.owned_quantity}`
                    : ""}
                </Text>
              </View>
              <Pressable
                onPress={() => onAdd(item)}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary"
                accessibilityRole="button"
                accessibilityLabel={`Ajouter ${item.name}`}
              >
                <Text className="text-lg font-bold text-primary-foreground">
                  +
                </Text>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

function SetsList({
  loading,
  series,
  onSelect,
}: {
  loading: boolean;
  series: { id: string; name: string; sets: CollectionSetSummary[] }[];
  onSelect: (set: CollectionSetSummary) => void;
}) {
  const rows = useMemo(
    () =>
      series.flatMap((serie) => [
        { kind: "series" as const, id: serie.id, name: serie.name },
        ...serie.sets.map((set) => ({ kind: "set" as const, set })),
      ]),
    [series],
  );

  if (loading) {
    return <Skeleton className="h-40 w-full rounded-2xl" />;
  }

  return (
    <View className="min-h-[320px] flex-1">
      <FlashList
        data={rows}
        keyExtractor={(item) =>
          item.kind === "series" ? `s-${item.id}` : item.set.id
        }
        renderItem={({ item }) =>
          item.kind === "series" ? (
            <Text className="mb-2 mt-3 font-semibold">{item.name}</Text>
          ) : (
            <Pressable
              onPress={() => onSelect(item.set)}
              className="mb-2 flex-row items-center gap-3 rounded-2xl border border-border p-3"
            >
              {item.set.logo ? (
                <Image
                  source={{ uri: item.set.logo }}
                  style={{ width: 40, height: 40 }}
                  contentFit="contain"
                />
              ) : (
                <View className="h-10 w-10 rounded-lg bg-muted" />
              )}
              <View className="min-w-0 flex-1">
                <Text className="font-semibold" numberOfLines={1}>
                  {item.set.name}
                </Text>
                <Text variant="caption">
                  {item.set.owned_count}
                  {item.set.official_count
                    ? ` / ${item.set.official_count}`
                    : ""}
                </Text>
              </View>
            </Pressable>
          )
        }
      />
    </View>
  );
}

function SetChecklist({
  loading,
  data,
  onToggle,
}: {
  loading: boolean;
  data:
    | {
        set: CollectionSetSummary;
        cards: CollectionSetCard[];
        missing_for_sale_count: number;
      }
    | undefined;
  onToggle: (card: CollectionSetCard) => void;
}) {
  const [filter, setFilter] = useState<"all" | "owned" | "missing">("all");
  const cards = useMemo(() => {
    const list = data?.cards ?? [];
    if (filter === "owned") return list.filter((c) => c.owned_quantity > 0);
    if (filter === "missing") return list.filter((c) => c.owned_quantity === 0);
    return list;
  }, [data?.cards, filter]);

  if (loading || !data) {
    return <Skeleton className="h-40 w-full rounded-2xl" />;
  }

  const official = data.set.official_count ?? data.cards.length;
  const pct =
    official > 0 ? Math.round((data.set.owned_count / official) * 100) : 0;

  return (
    <View className="min-h-[320px] flex-1 gap-2">
      <Text className="font-semibold">
        {data.set.owned_count} / {official} · {pct} %
      </Text>
      {data.missing_for_sale_count > 0 ? (
        <Pressable
          onPress={() => {
            usePendingFeedFiltersStore.getState().setPending({
              set: data.set.name,
            });
            router.push("/(tabs)");
          }}
        >
          <Text className="text-sm font-semibold text-primary">
            {data.missing_for_sale_count} cartes manquantes sont en vente
          </Text>
        </Pressable>
      ) : null}
      <View className="flex-row gap-2">
        {(
          [
            ["all", "Toutes"],
            ["owned", "Possédées"],
            ["missing", "Manquantes"],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            onPress={() => setFilter(id)}
            className={
              filter === id
                ? "rounded-full bg-secondary px-3 py-1.5"
                : "rounded-full border border-border px-3 py-1.5"
            }
          >
            <Text className="text-xs font-semibold">{label}</Text>
          </Pressable>
        ))}
      </View>
      <FlashList
        data={cards}
        numColumns={3}
        keyExtractor={(item) => item.card_key}
        renderItem={({ item }) => {
          const owned = item.owned_quantity > 0;
          return (
            <Pressable
              onPress={() => onToggle(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: owned }}
              accessibilityLabel={`${item.name} ${item.local_id ?? ""}, ${owned ? "possédée" : "manquante"}, quantité ${item.owned_quantity}`}
              className="flex-1 p-1"
            >
              <View
                className="aspect-[5/7] overflow-hidden rounded-xl border border-border bg-muted"
                style={{ opacity: owned ? 1 : 0.4 }}
              >
                {item.image_url ? (
                  <Image
                    source={{ uri: item.image_url }}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="contain"
                  />
                ) : null}
              </View>
              <Text variant="caption" numberOfLines={1}>
                {item.local_id} {owned ? `×${item.owned_quantity}` : ""}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
