import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashList } from "@shopify/flash-list";
import {
  Eye,
  EyeOff,
  LayoutGrid,
  Layers,
  List,
  MoreHorizontal,
  Plus,
  Search,
} from "lucide-react-native";
import {
  CARD_CONDITIONS,
  CONDITION_LABELS,
  type CardCondition,
  type CollectionGroupDto,
  type CollectionItemDto,
  type CollectionPeriod,
} from "@deckdealr/shared";

import { CollectionAddSheet } from "@/components/collection/add-sheet";
import { CollectionRow } from "@/components/collection/collection-row";
import { CollectionSkeleton } from "@/components/collection/collection-skeleton";
import { CollectionTile } from "@/components/collection/collection-tile";
import { routeKeyForGroup } from "@/components/collection/format";
import { CollectionValueHeader } from "@/components/collection/value-header";
import { MobileHeader } from "@/components/layout/mobile-header";
import { AuthRequired, EmptyState, ErrorState } from "@/components/shared";
import { DropdownMenu, Input, Text, toast } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import {
  useCollectionHistory,
  useCollectionList,
  useCollectionPreferences,
  useDeleteCollectionItem,
  useHideCollectionAmounts,
  usePatchCollectionPreferences,
  useRestoreCollectionItem,
} from "@/hooks/use-collection";
import type { CollectionListFilters } from "@/lib/api/collection";
import { useThemeColor } from "@/lib/theme-colors";

type ViewMode = "list" | "grid";
type SortKey = NonNullable<CollectionListFilters["sort"]>;

const SORTS: { id: SortKey; label: string }[] = [
  { id: "value", label: "Valeur" },
  { id: "change", label: "Variation" },
  { id: "recent", label: "Ajout récent" },
  { id: "name", label: "Nom" },
  { id: "set", label: "Extension" },
];

export default function CollectionScreen() {
  const { user, loading: authLoading } = useAuth();
  const muted = useThemeColor("mutedForeground");
  const foreground = useThemeColor("foreground");
  const primary = useThemeColor("primary");

  const { hidden, toggle } = useHideCollectionAmounts();
  const [period, setPeriod] = useState<CollectionPeriod>("30d");
  const [view, setView] = useState<ViewMode>("list");
  const [sort, setSort] = useState<SortKey>("value");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [condition, setCondition] = useState<CardCondition | undefined>();
  const [graded, setGraded] = useState(false);
  const [unidentified, setUnidentified] = useState(false);
  const [unpriced, setUnpriced] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<"home" | "search" | "scan">("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const filters: CollectionListFilters = useMemo(
    () => ({
      q: query.trim() || undefined,
      condition,
      graded: graded ? "true" : undefined,
      unidentified: unidentified ? "true" : undefined,
      unpriced: unpriced ? "true" : undefined,
      sort,
    }),
    [condition, graded, query, sort, unidentified, unpriced],
  );

  const list = useCollectionList(filters);
  const history = useCollectionHistory(period);
  const prefs = useCollectionPreferences();
  const patchPrefs = usePatchCollectionPreferences();
  const removeItem = useDeleteCollectionItem();
  const restoreItem = useRestoreCollectionItem();

  const groups = useMemo(
    () => list.data?.pages.flatMap((page) => page.groups) ?? [],
    [list.data],
  );
  const totals = list.data?.pages[0]?.totals;
  const hasFilters = Boolean(
    query.trim() || condition || graded || unidentified || unpriced,
  );
  const isEmpty =
    !list.isLoading && !list.isError && groups.length === 0 && !hasFilters;

  const openGroup = useCallback((group: CollectionGroupDto) => {
    const key = encodeURIComponent(routeKeyForGroup(group));
    router.push(`/profile/collection/${key}?variant=${group.variant}` as Href);
  }, []);

  const handleRemoveGroup = useCallback(
    async (group: CollectionGroupDto) => {
      const copies = group.items;
      if (copies.length > 10) {
        toast.warning("Retirez d’abord les exemplaires depuis la fiche.");
        return;
      }
      try {
        const snapshots: CollectionItemDto[] = [];
        for (const copy of copies) {
          const deleted = await removeItem.mutateAsync(copy.id);
          snapshots.push(deleted ?? copy);
        }
        toast.success("Carte retirée", {
          action: {
            label: "Annuler",
            onPress: () => {
              for (const snapshot of snapshots) {
                void restoreItem.mutateAsync({
                  id: snapshot.id,
                  snapshot,
                });
              }
            },
          },
          duration: 5000,
        });
      } catch (error) {
        toast.error(
          "Impossible de retirer cette carte.",
          error instanceof Error ? error.message : undefined,
        );
      }
    },
    [removeItem, restoreItem],
  );

  if (!user) {
    return (
      <View className="flex-1 bg-background">
        <Stack.Screen options={{ headerShown: false }} />
        <MobileHeader title="Ma collection" fallbackHref="/(tabs)/profile" />
        {authLoading ? null : (
          <SafeAreaView edges={["bottom"]} className="flex-1">
            <AuthRequired
              icon={<Layers size={28} color={primary} />}
              title="Connectez-vous pour voir votre collection"
              description="Suivez la valeur estimée de vos cartes, en toute confidentialité."
              returnTo="/profile/collection"
            />
          </SafeAreaView>
        )}
      </View>
    );
  }

  const header = (
    <View className="pb-3">
      <CollectionValueHeader
        totals={totals}
        hidden={hidden}
        period={period}
        onPeriodChange={setPeriod}
        history={history.data}
        historyLoading={history.isLoading}
      />
      <View className="mt-4 gap-3 px-4">
        <View className="flex-row items-center justify-between">
          <Text className="font-semibold">
            Mes cartes ({totals?.copy_count ?? groups.length})
          </Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setSearchOpen((v) => !v)}
              className="h-10 w-10 items-center justify-center"
              accessibilityLabel="Rechercher dans la collection"
            >
              <Search size={18} color={foreground} />
            </Pressable>
            <Pressable
              onPress={() => setView((v) => (v === "list" ? "grid" : "list"))}
              className="h-10 w-10 items-center justify-center"
              accessibilityLabel={
                view === "list" ? "Afficher en grille" : "Afficher en liste"
              }
            >
              {view === "list" ? (
                <LayoutGrid size={18} color={foreground} />
              ) : (
                <List size={18} color={foreground} />
              )}
            </Pressable>
            <Pressable
              onPress={() => setSortOpen(true)}
              className="h-10 items-center justify-center px-2"
              accessibilityLabel="Trier"
            >
              <Text className="text-xs font-semibold">Tri</Text>
            </Pressable>
          </View>
        </View>
        {searchOpen ? (
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder="Rechercher dans votre collection"
            autoCapitalize="none"
            accessibilityLabel="Rechercher dans votre collection"
          />
        ) : null}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {CARD_CONDITIONS.map((value) => (
            <FilterChip
              key={value}
              label={CONDITION_LABELS[value]}
              active={condition === value}
              onPress={() =>
                setCondition((prev) => (prev === value ? undefined : value))
              }
            />
          ))}
          <FilterChip
            label="Gradées"
            active={graded}
            onPress={() => setGraded((v) => !v)}
          />
          <FilterChip
            label="À identifier"
            active={unidentified}
            onPress={() => setUnidentified((v) => !v)}
          />
          <FilterChip
            label="Sans cote"
            active={unpriced}
            onPress={() => setUnpriced((v) => !v)}
          />
        </ScrollView>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      <MobileHeader
        title="Ma collection"
        fallbackHref="/(tabs)/profile"
        rightAction={
          <View className="flex-row items-center">
            <Pressable
              onPress={toggle}
              className="h-10 w-10 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={
                hidden ? "Afficher les montants" : "Masquer les montants"
              }
            >
              {hidden ? (
                <EyeOff size={20} color={foreground} />
              ) : (
                <Eye size={20} color={foreground} />
              )}
            </Pressable>
            <Pressable
              onPress={() => setMenuOpen(true)}
              className="h-10 w-10 items-center justify-center"
              accessibilityLabel="Réglages de la collection"
            >
              <MoreHorizontal size={20} color={foreground} />
            </Pressable>
          </View>
        }
      />

      <SafeAreaView edges={["bottom"]} className="flex-1">
        {list.isLoading ? (
          <CollectionSkeleton />
        ) : list.isError ? (
          <ErrorState
            title="Impossible de charger votre collection."
            description="Vérifiez votre connexion puis réessayez."
            action={{ label: "Réessayer", onPress: () => void list.refetch() }}
          />
        ) : isEmpty ? (
          <EmptyState
            icon={<Layers size={28} color={muted} />}
            title="Votre collection commence ici"
            description="Ajoutez vos cartes pour suivre leur valeur."
            action={{
              label: "Scanner une carte",
              onPress: () => {
                setAddMode("scan");
                setAddOpen(true);
              },
            }}
            secondaryAction={{
              label: "Rechercher une carte",
              onPress: () => {
                setAddMode("search");
                setAddOpen(true);
              },
            }}
          />
        ) : (
          <FlashList
            data={groups}
            key={view}
            numColumns={view === "grid" ? 2 : 1}
            keyExtractor={(item) => item.group_key}
            ListHeaderComponent={header}
            contentContainerStyle={{ paddingBottom: 96 }}
            onEndReached={() => {
              if (list.hasNextPage && !list.isFetchingNextPage) {
                void list.fetchNextPage();
              }
            }}
            refreshControl={
              <RefreshControl
                refreshing={list.isRefetching && !list.isFetchingNextPage}
                onRefresh={() => {
                  void list.refetch();
                  void history.refetch();
                }}
                tintColor={primary}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon={<Search size={28} color={muted} />}
                title="Aucun résultat"
                description="Modifiez vos filtres ou votre recherche."
              />
            }
            renderItem={({ item }) =>
              view === "grid" ? (
                <CollectionTile
                  group={item}
                  hidden={hidden}
                  onPress={() => openGroup(item)}
                />
              ) : (
                <View className="px-4 pb-2">
                  <CollectionRow
                    group={item}
                    hidden={hidden}
                    onPress={() => openGroup(item)}
                    onLongPress={() => {
                      const owned = item.items.find(
                        (copy) => copy.status === "owned" && copy.card_key,
                      );
                      if (owned) {
                        router.push({
                          pathname: "/(tabs)/sell",
                          params: {
                            collection_item_id: owned.id,
                            card_key: owned.card_key ?? "",
                            variant: owned.variant,
                            condition: owned.condition ?? "",
                          },
                        });
                        return;
                      }
                      void handleRemoveGroup(item);
                    }}
                  />
                </View>
              )
            }
          />
        )}

        {!isEmpty && !list.isLoading ? (
          <Pressable
            onPress={() => {
              setAddMode("home");
              setAddOpen(true);
            }}
            className="absolute bottom-6 right-4 h-14 flex-row items-center gap-2 rounded-full bg-primary px-5"
            accessibilityRole="button"
            accessibilityLabel="Ajouter des cartes"
          >
            <Plus size={20} color="#fff" />
            <Text className="font-semibold text-primary-foreground">
              Ajouter
            </Text>
          </Pressable>
        ) : null}
      </SafeAreaView>

      <CollectionAddSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        initialMode={addMode}
      />

      <DropdownMenu
        open={sortOpen}
        onOpenChange={setSortOpen}
        items={SORTS.map((item) => ({
          label: item.label,
          onPress: () => setSort(item.id),
        }))}
      />

      <DropdownMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        items={[
          {
            label: prefs.data?.auto_add_purchases
              ? "Achats auto : activé"
              : "Achats auto : désactivé",
            onPress: () => {
              const next = !(prefs.data?.auto_add_purchases ?? true);
              void patchPrefs.mutateAsync(next).then(() => {
                toast.success(
                  next
                    ? "Vos achats seront ajoutés automatiquement."
                    : "Les achats ne seront plus ajoutés automatiquement.",
                );
              });
            },
          },
        ]}
      />
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={
        active
          ? "rounded-full bg-primary px-3 py-1.5"
          : "rounded-full border border-border px-3 py-1.5"
      }
    >
      <Text
        className={
          active
            ? "text-xs font-medium text-primary-foreground"
            : "text-xs font-medium"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
