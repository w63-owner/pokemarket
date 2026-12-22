import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  queryKeys,
  type CardCondition,
  type CardmarketVariant,
  type CollectionItemDto,
  type CollectionItemPatch,
  type CollectionItemWrite,
  type CollectionListResponse,
  type CollectionPeriod,
} from "@deckdealr/shared";

import {
  addCollectionItem,
  deleteCollectionItem,
  fetchCollectionGroup,
  fetchCollectionHistory,
  fetchCollectionItem,
  fetchCollectionList,
  fetchCollectionPreferences,
  fetchCollectionSet,
  fetchCollectionSets,
  fetchCollectionSummary,
  patchCollectionItem,
  patchCollectionPreferences,
  restoreCollectionItem,
  searchCollectionCatalog,
  type CollectionListFilters,
} from "@/lib/api/collection";
import { haptic } from "@/lib/haptics";

export const COLLECTION_HIDE_AMOUNTS_KEY = "deckdealr.collection.hideAmounts";

let sessionCondition: CardCondition = "NEAR_MINT";

export function getSessionCondition(): CardCondition {
  return sessionCondition;
}

export function rememberSessionCondition(condition: CardCondition): void {
  sessionCondition = condition;
}

function filtersToQuery(
  filters: CollectionListFilters,
): Record<string, string | undefined> {
  return {
    q: filters.q,
    set: filters.set,
    rarity: filters.rarity,
    condition: filters.condition,
    graded: filters.graded,
    unidentified: filters.unidentified,
    unpriced: filters.unpriced,
    sort: filters.sort ?? "value",
  };
}

export function useHideCollectionAmounts() {
  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(COLLECTION_HIDE_AMOUNTS_KEY)
      .then((value) => {
        if (!cancelled) setHidden(value === "1");
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      void AsyncStorage.setItem(COLLECTION_HIDE_AMOUNTS_KEY, next ? "1" : "0");
      return next;
    });
    haptic("select");
  }, []);

  return { hidden, ready, toggle };
}

export function useCollectionSummary() {
  return useQuery({
    queryKey: queryKeys.collection.summary(),
    queryFn: fetchCollectionSummary,
    staleTime: 30_000,
  });
}

export function useCollectionHistory(period: CollectionPeriod) {
  return useQuery({
    queryKey: queryKeys.collection.history(period),
    queryFn: () => fetchCollectionHistory(period),
    staleTime: 60_000,
  });
}

export function useCollectionList(filters: CollectionListFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.collection.list(filtersToQuery(filters)),
    queryFn: ({ pageParam }) =>
      fetchCollectionList({ ...filters, cursor: pageParam, limit: 30 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: CollectionListResponse) =>
      lastPage.next_cursor ?? undefined,
    staleTime: 20_000,
  });
}

export function useCollectionSearch(query: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.collection.search(query),
    queryFn: () => searchCollectionCatalog(query),
    enabled: enabled && query.trim().length >= 2,
    staleTime: 30_000,
  });
}

export function useCollectionSets(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.collection.sets(),
    queryFn: fetchCollectionSets,
    enabled,
    staleTime: 60_000,
  });
}

export function useCollectionSet(setId: string | null) {
  return useQuery({
    queryKey: queryKeys.collection.set(setId ?? ""),
    queryFn: () => fetchCollectionSet(setId as string),
    enabled: Boolean(setId),
    staleTime: 20_000,
  });
}

export function useCollectionGroup(
  cardKey: string,
  variant: CardmarketVariant,
) {
  return useQuery({
    queryKey: queryKeys.collection.group(cardKey, variant),
    queryFn: () => fetchCollectionGroup(cardKey, variant),
    enabled: cardKey.length > 0,
    staleTime: 20_000,
  });
}

export function useCollectionItem(id: string | null) {
  return useQuery({
    queryKey: queryKeys.collection.item(id ?? ""),
    queryFn: () => fetchCollectionItem(id as string),
    enabled: Boolean(id),
  });
}

export function useCollectionPreferences() {
  return useQuery({
    queryKey: queryKeys.collection.preferences(),
    queryFn: fetchCollectionPreferences,
    staleTime: 60_000,
  });
}

function invalidateCollection(qc: ReturnType<typeof useQueryClient>) {
  return qc.invalidateQueries({ queryKey: queryKeys.collection.all });
}

export function useAddCollectionItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CollectionItemWrite) => addCollectionItem(body),
    onSuccess: () => {
      haptic("success");
      void invalidateCollection(qc);
    },
  });
}

export function usePatchCollectionItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CollectionItemPatch }) =>
      patchCollectionItem(id, body),
    onSuccess: () => {
      void invalidateCollection(qc);
    },
  });
}

export function useDeleteCollectionItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCollectionItem(id),
    onSuccess: () => {
      haptic("warning");
      void invalidateCollection(qc);
    },
  });
}

export function useRestoreCollectionItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      snapshot,
    }: {
      id: string;
      snapshot?: CollectionItemDto | null;
    }) => restoreCollectionItem(id, snapshot),
    onSuccess: () => {
      haptic("success");
      void invalidateCollection(qc);
    },
  });
}

export function usePatchCollectionPreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (autoAdd: boolean) =>
      patchCollectionPreferences({ auto_add_purchases: autoAdd }),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: queryKeys.collection.preferences(),
      });
    },
  });
}
