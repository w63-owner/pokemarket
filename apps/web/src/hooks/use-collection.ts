"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  queryKeys,
  type CardmarketVariant,
  type CollectionItemPatch,
  type CollectionItemWrite,
  type CollectionListResponse,
  type CollectionPeriod,
  type CollectionSearchHit,
} from "@deckdealr/shared";
import {
  addCollectionItem,
  deleteCollectionItem,
  fetchCollectionGroup,
  fetchCollectionHistory,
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
} from "@/lib/collection-client";

export const COLLECTION_HIDE_AMOUNTS_KEY = "deckdealr.collection.hideAmounts";

const hideAmountsListeners = new Set<() => void>();

function subscribeHideAmounts(onStoreChange: () => void) {
  hideAmountsListeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    hideAmountsListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getHideAmountsSnapshot() {
  try {
    return window.localStorage.getItem(COLLECTION_HIDE_AMOUNTS_KEY) === "1";
  } catch {
    return false;
  }
}

function getHideAmountsServerSnapshot() {
  return false;
}

function emitHideAmountsChange() {
  for (const listener of hideAmountsListeners) listener();
}

export function useHideCollectionAmounts() {
  const hideAmounts = useSyncExternalStore(
    subscribeHideAmounts,
    getHideAmountsSnapshot,
    getHideAmountsServerSnapshot,
  );

  const toggleHideAmounts = useCallback(() => {
    try {
      const next = !getHideAmountsSnapshot();
      window.localStorage.setItem(
        COLLECTION_HIDE_AMOUNTS_KEY,
        next ? "1" : "0",
      );
    } catch {
      // Ignore quota / private-mode failures.
    }
    emitHideAmountsChange();
  }, []);

  return { hideAmounts, toggleHideAmounts };
}

export function useCollectionList(filters: CollectionListFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.collection.list({
      q: filters.q,
      set: filters.set,
      rarity: filters.rarity,
      condition: filters.condition,
      graded: filters.graded,
      unidentified: filters.unidentified,
      unpriced: filters.unpriced,
      sort: filters.sort ?? "value",
    }),
    queryFn: ({ pageParam }) =>
      fetchCollectionList({
        ...filters,
        cursor: pageParam,
        limit: 30,
        sort: filters.sort ?? "value",
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
  });
}

export function useCollectionSummary() {
  return useQuery({
    queryKey: queryKeys.collection.summary(),
    queryFn: fetchCollectionSummary,
  });
}

export function useCollectionHistory(period: CollectionPeriod) {
  return useQuery({
    queryKey: queryKeys.collection.history(period),
    queryFn: () => fetchCollectionHistory(period),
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
  });
}

export function useCollectionSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: queryKeys.collection.search(trimmed),
    queryFn: () => searchCollectionCatalog(trimmed),
    enabled: trimmed.length >= 2,
  });
}

export function useCollectionSets() {
  return useQuery({
    queryKey: queryKeys.collection.sets(),
    queryFn: fetchCollectionSets,
  });
}

export function useCollectionSet(setId: string | null) {
  return useQuery({
    queryKey: queryKeys.collection.set(setId ?? ""),
    queryFn: () => fetchCollectionSet(setId!),
    enabled: !!setId,
  });
}

export function useCollectionPreferences() {
  return useQuery({
    queryKey: queryKeys.collection.preferences(),
    queryFn: fetchCollectionPreferences,
  });
}

function invalidateCollection(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: queryKeys.collection.all });
}

export function useAddCollectionItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CollectionItemWrite) => addCollectionItem(body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.collection.all });

      if (body.card_key) {
        const searchQueries = queryClient.getQueriesData<{
          results: CollectionSearchHit[];
        }>({ queryKey: ["collection", "search"] });

        for (const [key, data] of searchQueries) {
          if (!data) continue;
          queryClient.setQueryData(key, {
            ...data,
            results: data.results.map((hit) =>
              hit.card_key === body.card_key
                ? {
                    ...hit,
                    owned_quantity: hit.owned_quantity + (body.quantity ?? 1),
                  }
                : hit,
            ),
          });
        }

        const setQueries = queryClient.getQueriesData<{
          cards: Array<{ card_key: string; owned_quantity: number }>;
        }>({ queryKey: ["collection", "set"] });

        for (const [key, data] of setQueries) {
          if (!data) continue;
          queryClient.setQueryData(key, {
            ...data,
            cards: data.cards.map((card) =>
              card.card_key === body.card_key
                ? {
                    ...card,
                    owned_quantity: card.owned_quantity + (body.quantity ?? 1),
                  }
                : card,
            ),
          });
        }
      }

      return {
        previousSearch: queryClient.getQueriesData({
          queryKey: ["collection", "search"],
        }),
      };
    },
    onError: (error: Error, _body, context) => {
      if (context?.previousSearch) {
        for (const [key, data] of context.previousSearch) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(error.message || "Impossible d’ajouter cette carte.");
    },
    onSuccess: (result) => {
      toast.success(
        result.merged
          ? "Quantité mise à jour dans votre collection."
          : "Carte ajoutée à votre collection.",
      );
    },
    onSettled: () => invalidateCollection(queryClient),
  });
}

export function usePatchCollectionItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: CollectionItemPatch }) =>
      patchCollectionItem(id, patch),
    onError: (error: Error) => {
      toast.error(error.message || "Impossible de modifier cet exemplaire.");
    },
    onSuccess: (result) => {
      if (result.deleted) {
        toast.success("Exemplaire retiré.", {
          action: {
            label: "Annuler",
            onClick: () => {
              void restoreCollectionItem(result.item.id, result.item)
                .then(() => invalidateCollection(queryClient))
                .catch((error: unknown) => {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Impossible de restaurer cet exemplaire.",
                  );
                });
            },
          },
        });
      }
    },
    onSettled: () => invalidateCollection(queryClient),
  });
}

export function useDeleteCollectionItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteCollectionItem(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.collection.all });
      const previousLists = queryClient.getQueriesData<{
        pages: CollectionListResponse[];
      }>({ queryKey: ["collection", "list"] });

      queryClient.setQueriesData<{ pages: CollectionListResponse[] }>(
        { queryKey: ["collection", "list"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              groups: page.groups
                .map((group) => ({
                  ...group,
                  items: group.items.filter((item) => item.id !== id),
                }))
                .filter((group) => group.items.length > 0),
            })),
          };
        },
      );

      return { previousLists };
    },
    onError: (error: Error, _id, context) => {
      if (context?.previousLists) {
        for (const [key, data] of context.previousLists) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(error.message || "Impossible de retirer cet exemplaire.");
    },
    onSuccess: (data, id) => {
      toast.success("Exemplaire retiré.", {
        action: {
          label: "Annuler",
          onClick: () => {
            void restoreCollectionItem(id, data.item)
              .then(() => invalidateCollection(queryClient))
              .catch((error: unknown) => {
                toast.error(
                  error instanceof Error
                    ? error.message
                    : "Impossible de restaurer cet exemplaire.",
                );
              });
          },
        },
      });
    },
    onSettled: () => invalidateCollection(queryClient),
  });
}

export function usePatchCollectionPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (autoAddPurchases: boolean) =>
      patchCollectionPreferences(autoAddPurchases),
    onMutate: async (autoAddPurchases) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.collection.preferences(),
      });
      const previous = queryClient.getQueryData(
        queryKeys.collection.preferences(),
      );
      queryClient.setQueryData(queryKeys.collection.preferences(), {
        auto_add_purchases: autoAddPurchases,
      });
      return { previous };
    },
    onError: (error: Error, _value, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          queryKeys.collection.preferences(),
          context.previous,
        );
      }
      toast.error(error.message || "Impossible d’enregistrer vos préférences.");
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.collection.preferences(),
      }),
  });
}

export function useCollectionTotalsFromList(
  pages: CollectionListResponse[] | undefined,
) {
  return useMemo(() => pages?.[0]?.totals, [pages]);
}
