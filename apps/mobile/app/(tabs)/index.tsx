import { useCallback, useEffect, useState } from "react";
import { Keyboard, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { FEATURE_FLAGS } from "@deckdealr/shared";

import { useInfiniteFeed } from "@/hooks/use-infinite-feed";
import { useFeedFilters, countActiveFilters } from "@/hooks/use-feed-filters";
import { useDebounce } from "@/hooks/use-debounce";
import { useFeatureFlag } from "@/hooks/use-feature-flags";
import { FeedGrid } from "@/components/feed/feed-grid";
import { FeedFilters } from "@/components/feed/feed-filters";
import { CardSuggestionsList } from "@/components/feed/card-suggestions-list";
import { BrandWordmark, TabHeader } from "@/components/layout";
import { CARD_SEARCH_MIN_LENGTH, parseCardQuery } from "@/lib/api/tcgdex";
import { usePendingFeedFiltersStore } from "@/lib/stores/pending-feed-filters";

export default function HomeScreen() {
  const { q: rawQuery } = useLocalSearchParams<{
    q?: string | string[];
  }>();
  const routeQuery = Array.isArray(rawQuery)
    ? (rawQuery[0] ?? "")
    : (rawQuery ?? "");
  const { filters, setFilters, update, reset } = useFeedFilters({
    q: routeQuery || undefined,
  });
  const consumePendingFilters = usePendingFeedFiltersStore((s) => s.consume);
  const [searchValue, setSearchValue] = useState(routeQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { enabled: searchEnabled } = useFeatureFlag(FEATURE_FLAGS.HOME_SEARCH);

  const debouncedSearch = useDebounce(searchValue, 250);

  const activeCount = countActiveFilters(filters);
  const parsed = parseCardQuery(debouncedSearch);
  const showSuggestions =
    searchEnabled &&
    searchFocused &&
    parsed.name.length >= CARD_SEARCH_MIN_LENGTH;

  const query = useInfiniteFeed(filters);
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  useEffect(() => {
    setSearchValue(routeQuery);
    update({ q: routeQuery || undefined });
  }, [routeQuery, update]);

  useFocusEffect(
    useCallback(() => {
      const pendingFilters = consumePendingFilters();
      if (!pendingFilters) return;

      setSearchValue(pendingFilters.q ?? "");
      setSearchFocused(false);
      setSheetOpen(false);
      setFilters({ ...pendingFilters });
    }, [consumePendingFilters, setFilters]),
  );

  useEffect(() => {
    // Ignore an obsolete debounced value while a route or saved search is
    // synchronising both controls. It will catch up with `searchValue` before
    // being allowed to update the filter query.
    if (debouncedSearch !== searchValue) return;

    const next = debouncedSearch.trim();
    if (next === (filters.q ?? "")) return;
    update({ q: next || undefined });
  }, [debouncedSearch, filters.q, searchValue, update]);

  const handleSelectCard = useCallback(
    (card: {
      name: string;
      set_name: string | null;
      series_name: string | null;
      local_id: string | null;
      set_official_count: number | null;
    }) => {
      const cardNumber =
        card.local_id && card.set_official_count
          ? `${card.local_id}/${card.set_official_count}`
          : (card.local_id ?? undefined);

      setSearchValue(card.name);
      update({
        q: card.name,
        set: card.set_name ?? undefined,
        series: card.series_name ?? undefined,
        card_number: cardNumber,
      });
      setSearchFocused(false);
      Keyboard.dismiss();
    },
    [update],
  );

  const handleSubmitSearch = useCallback(
    (v: string) => {
      update({ q: v.trim() || undefined });
      setSearchFocused(false);
      Keyboard.dismiss();
    },
    [update],
  );

  const handleClearSearch = useCallback(() => {
    setSearchValue("");
    update({ q: undefined });
  }, [update]);

  const handleResetFilters = useCallback(() => {
    setSearchValue("");
    reset();
    setSheetOpen(false);
  }, [reset]);

  return (
    <View className="flex-1 bg-background">
      <TabHeader title={<BrandWordmark />} />
      <View className="bg-background px-4 pb-3 pt-3">
        <FeedFilters
          filters={filters}
          showSearch={searchEnabled}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          onSearchSubmit={handleSubmitSearch}
          onSearchClear={handleClearSearch}
          onSearchFocus={() => setSearchFocused(true)}
          onSearchBlur={() => setSearchFocused(false)}
          onChange={update}
          onReset={handleResetFilters}
          activeCount={activeCount}
          sheetOpen={sheetOpen}
          onSheetOpenChange={setSheetOpen}
        />
      </View>

      {showSuggestions ? (
        <CardSuggestionsList
          query={debouncedSearch}
          onSelect={handleSelectCard}
        />
      ) : (
        <FeedGrid
          data={items}
          loading={query.isLoading}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={() => query.refetch()}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) {
              query.fetchNextPage();
            }
          }}
          isFetchingMore={query.isFetchingNextPage}
          error={
            query.isError
              ? {
                  message: query.error.message,
                  onRetry: () => {
                    void query.refetch();
                  },
                }
              : undefined
          }
          emptyMessage={
            activeCount > 0
              ? "Aucune annonce ne correspond aux filtres"
              : "Le feed est vide"
          }
        />
      )}
    </View>
  );
}
