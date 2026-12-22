import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams, type Href } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ImageIcon, MoreHorizontal, X } from "lucide-react-native";
import type { CardmarketVariant, CollectionItemDto } from "@deckdealr/shared";

import { CollectionEditSheet } from "@/components/collection/edit-sheet";
import { ConditionBadge } from "@/components/collection/condition-badge";
import {
  cardNumberLabel,
  formatCollectionAmount,
  variantLabel,
} from "@/components/collection/format";
import { ChangeBadge } from "@/components/collection/change-badge";
import { PriceHistoryChart } from "@/components/listing/price-history-chart";
import { MobileHeader } from "@/components/layout/mobile-header";
import { AuthRequired, ErrorState } from "@/components/shared";
import {
  Badge,
  Button,
  DropdownMenu,
  Sheet,
  Skeleton,
  Text,
  toast,
} from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import {
  useAddCollectionItem,
  useCollectionGroup,
  useDeleteCollectionItem,
  useHideCollectionAmounts,
  usePatchCollectionItem,
  useRestoreCollectionItem,
  getSessionCondition,
} from "@/hooks/use-collection";
import { usePendingFeedFiltersStore } from "@/lib/stores/pending-feed-filters";
import { useThemeColor } from "@/lib/theme-colors";

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default function CollectionCardScreen() {
  const params = useLocalSearchParams<{
    cardKey: string;
    variant?: string;
  }>();
  const cardKey = decodeURIComponent(firstParam(params.cardKey));
  const variant = (
    firstParam(params.variant) === "holo" ? "holo" : "normal"
  ) as CardmarketVariant;

  const { user, loading: authLoading } = useAuth();
  const muted = useThemeColor("mutedForeground");
  const foreground = useThemeColor("foreground");
  const primary = useThemeColor("primary");
  const { hidden } = useHideCollectionAmounts();

  const groupQuery = useCollectionGroup(cardKey, variant);
  const patchItem = usePatchCollectionItem();
  const deleteItem = useDeleteCollectionItem();
  const restoreItem = useRestoreCollectionItem();
  const addItem = useAddCollectionItem();
  const setPending = usePendingFeedFiltersStore((s) => s.setPending);

  const [menuOpen, setMenuOpen] = useState(false);
  const [editItem, setEditItem] = useState<CollectionItemDto | null>(null);
  const [sellPickOpen, setSellPickOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  const group = groupQuery.data;
  const copies = group?.items ?? [];
  const ownedCopies = copies.filter(
    (item) => item.status === "owned" || item.status === "unidentified",
  );

  const name =
    group?.card?.name ?? copies[0]?.unidentified_label ?? "Carte à identifier";
  const number = cardNumberLabel(
    group?.card?.local_id,
    group?.card?.set_official_count,
  );

  const goSell = (item: CollectionItemDto) => {
    router.push({
      pathname: "/(tabs)/sell",
      params: {
        collection_item_id: item.id,
        card_key: item.card_key ?? "",
        variant: item.variant,
        condition: item.condition ?? "",
      },
    });
  };

  const handleSell = () => {
    if (ownedCopies.length === 0) {
      toast.info("Aucun exemplaire disponible à la vente.");
      return;
    }
    if (ownedCopies.length === 1 && ownedCopies[0]) {
      goSell(ownedCopies[0]);
      return;
    }
    setSellPickOpen(true);
  };

  const handleRemove = async (item: CollectionItemDto) => {
    try {
      const deleted = await deleteItem.mutateAsync(item.id);
      setEditItem(null);
      toast.success("Carte retirée", {
        action: {
          label: "Annuler",
          onPress: () => {
            void restoreItem.mutateAsync({
              id: item.id,
              snapshot: deleted ?? item,
            });
          },
        },
        duration: 5000,
      });
      if ((group?.items.length ?? 0) <= 1) {
        router.back();
      }
    } catch (error) {
      toast.error(
        "Impossible de retirer cet exemplaire.",
        error instanceof Error ? error.message : undefined,
      );
    }
  };

  if (!user) {
    return (
      <View className="flex-1 bg-background">
        <Stack.Screen options={{ headerShown: false }} />
        <MobileHeader fallbackHref="/profile/collection" />
        {authLoading ? null : (
          <AuthRequired
            icon={<ImageIcon size={28} color={primary} />}
            title="Connectez-vous pour voir cette carte"
            description="Votre collection est privée."
            returnTo={`/profile/collection/${encodeURIComponent(cardKey)}`}
          />
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      <MobileHeader
        fallbackHref="/profile/collection"
        rightAction={
          <Pressable
            onPress={() => setMenuOpen(true)}
            className="h-10 w-10 items-center justify-center"
            accessibilityLabel="Actions"
          >
            <MoreHorizontal size={20} color={foreground} />
          </Pressable>
        }
      />

      <SafeAreaView edges={["bottom"]} className="flex-1">
        {groupQuery.isLoading ? (
          <View className="gap-3 p-4">
            <Skeleton className="mx-auto h-56 w-40 rounded-xl" />
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </View>
        ) : groupQuery.isError || !group ? (
          <ErrorState
            title="Carte introuvable"
            description="Cette carte n’est plus dans votre collection."
            action={{
              label: "Retour",
              onPress: () => router.back(),
            }}
          />
        ) : (
          <>
            <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
              <Pressable
                onPress={() => {
                  if (group.card?.image_url) setZoomOpen(true);
                }}
                className="items-center py-4"
              >
                <View className="h-56 w-40 overflow-hidden rounded-xl border border-border bg-muted">
                  {group.card?.image_url ? (
                    <Image
                      source={{ uri: group.card.image_url }}
                      style={{ width: "100%", height: "100%" }}
                      contentFit="contain"
                    />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <ImageIcon size={28} color={muted} />
                    </View>
                  )}
                </View>
              </Pressable>

              <View className="gap-2 px-4">
                <Text variant="h2">{name}</Text>
                <Text variant="muted">
                  {[
                    group.card?.set_name,
                    number,
                    group.card?.language?.toUpperCase(),
                    variantLabel(group.variant),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text className="font-semibold tabular-nums text-foreground">
                    Cote{" "}
                    {group.unit_value != null
                      ? formatCollectionAmount(group.unit_value, hidden)
                      : "indisponible"}{" "}
                    (Near Mint)
                  </Text>
                  {group.trend_30d_percent != null ? (
                    <ChangeBadge
                      percent={group.trend_30d_percent}
                      suffix="sur 30 j"
                      compact
                    />
                  ) : null}
                </View>
                {group.unidentified ? (
                  <Badge variant="warning">À identifier</Badge>
                ) : null}
                {copies.some((item) => item.quote.isFloorValue) ? (
                  <Badge variant="outline">Valeur plancher</Badge>
                ) : null}
                {copies.some((item) => item.quote.isVolatile) ? (
                  <Badge variant="warning">
                    Cote volatile : peu de ventes récentes.
                  </Badge>
                ) : null}
              </View>

              {group.card_key ? (
                <View className="px-4">
                  <PriceHistoryChart
                    cardKey={group.card_key}
                    condition="NEAR_MINT"
                    language={group.card?.language ?? "fr"}
                    isGraded={false}
                    variant={group.variant}
                  />
                </View>
              ) : null}

              <View className="mt-4 gap-2 px-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-semibold">
                    Mes exemplaires ({group.quantity})
                  </Text>
                  <Text className="font-semibold tabular-nums">
                    {formatCollectionAmount(group.line_value, hidden)}
                  </Text>
                </View>
                {copies.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => setEditItem(item)}
                    className="rounded-2xl border border-border bg-card p-3"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-row flex-wrap items-center gap-2">
                        {item.is_graded ? (
                          <Badge variant="secondary">
                            {item.grading_company} {item.grade_note}
                          </Badge>
                        ) : item.condition ? (
                          <ConditionBadge condition={item.condition} />
                        ) : null}
                        <Text variant="caption">×{item.quantity}</Text>
                        {item.status === "listed" ? (
                          <Badge>En vente</Badge>
                        ) : null}
                      </View>
                      <Text className="font-semibold tabular-nums">
                        {item.line_value != null
                          ? formatCollectionAmount(item.line_value, hidden)
                          : "—"}
                      </Text>
                    </View>
                    <Text variant="caption" className="mt-1">
                      {item.purchase_price != null
                        ? `Payé ${formatCollectionAmount(item.purchase_price, hidden)}`
                        : "Prix d’achat non renseigné"}
                      {item.estimated_gain != null
                        ? ` · ${formatCollectionAmount(item.estimated_gain, hidden)}`
                        : ""}
                    </Text>
                    {item.status === "listed" && item.listing_id ? (
                      <Pressable
                        onPress={() =>
                          router.push(`/listing/${item.listing_id}` as Href)
                        }
                        className="mt-2"
                      >
                        <Text className="text-sm font-semibold text-primary">
                          Voir l’annonce
                        </Text>
                      </Pressable>
                    ) : null}
                  </Pressable>
                ))}

                {group.card_key ? (
                  <Button
                    variant="outline"
                    onPress={() => {
                      void addItem
                        .mutateAsync({
                          card_key: group.card_key,
                          variant: group.variant,
                          condition: getSessionCondition(),
                          is_graded: false,
                          quantity: 1,
                          source: "search",
                        })
                        .then((result) => {
                          toast.success(
                            result.merged
                              ? `Quantité : ${result.item.quantity}`
                              : "Exemplaire ajouté",
                          );
                          void groupQuery.refetch();
                        })
                        .catch((error: unknown) => {
                          toast.error(
                            "La carte n’a pas pu être ajoutée.",
                            error instanceof Error ? error.message : undefined,
                          );
                        });
                    }}
                  >
                    Ajouter un exemplaire
                  </Button>
                ) : null}

                {group.card?.name ? (
                  <Pressable
                    onPress={() => {
                      setPending({ q: group.card?.name });
                      router.push("/(tabs)" as Href);
                    }}
                    className="mt-2 rounded-2xl border border-border p-3"
                  >
                    <Text className="font-semibold">Sur TheDeckDealr</Text>
                    <Text variant="muted">
                      Voir les annonces de cette carte
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </ScrollView>

            <View className="absolute inset-x-0 bottom-0 border-t border-border bg-card px-4 py-3">
              <SafeAreaView edges={["bottom"]}>
                <Button onPress={handleSell}>Vendre</Button>
              </SafeAreaView>
            </View>
          </>
        )}
      </SafeAreaView>

      <CollectionEditSheet
        open={Boolean(editItem)}
        onOpenChange={(open) => {
          if (!open) setEditItem(null);
        }}
        item={editItem}
        saving={patchItem.isPending}
        onSave={(patch) => {
          if (!editItem) return;
          void patchItem
            .mutateAsync({ id: editItem.id, body: patch })
            .then(() => {
              toast.success("Exemplaire mis à jour");
              setEditItem(null);
              void groupQuery.refetch();
            })
            .catch((error: unknown) => {
              toast.error(
                "Impossible d’enregistrer.",
                error instanceof Error ? error.message : undefined,
              );
            });
        }}
        onRemove={() => {
          if (editItem) void handleRemove(editItem);
        }}
      />

      <Sheet open={sellPickOpen} onOpenChange={setSellPickOpen}>
        <Text variant="h4">Quel exemplaire vendre ?</Text>
        <View className="mt-3 gap-2 pb-4">
          {ownedCopies.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                setSellPickOpen(false);
                goSell(item);
              }}
              className="rounded-2xl border border-border p-3"
            >
              <Text className="font-semibold">
                {item.is_graded
                  ? `${item.grading_company} ${item.grade_note}`
                  : (item.condition ?? "Near Mint")}{" "}
                · ×{item.quantity}
              </Text>
            </Pressable>
          ))}
        </View>
      </Sheet>

      <DropdownMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        items={[
          {
            label: "Modifier",
            onPress: () => {
              const first = copies[0];
              if (first) setEditItem(first);
            },
          },
          {
            label: "Retirer",
            destructive: true,
            onPress: () => {
              const first = copies[0];
              if (first) void handleRemove(first);
            },
          },
        ]}
      />

      <Modal
        visible={zoomOpen && Boolean(group?.card?.image_url)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomOpen(false)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/90"
          onPress={() => setZoomOpen(false)}
        >
          {group?.card?.image_url ? (
            <Image
              source={{ uri: group.card.image_url }}
              style={{ width: "90%", height: "70%" }}
              contentFit="contain"
            />
          ) : null}
          <View className="absolute right-4 top-14">
            <X size={24} color="#fff" />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
