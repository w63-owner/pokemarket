import { useQuery } from "@tanstack/react-query";
import {
  FEATURE_FLAG_DEFAULTS,
  FEATURE_FLAG_KEYS,
  queryKeys,
  type FeatureFlag,
  type FeatureFlagsSnapshot,
} from "@deckdealr/shared";
import { api } from "@/lib/api/client";

const FEATURE_FLAGS_TIMEOUT_MS = 8_000;

async function fetchFeatureFlags(
  querySignal?: AbortSignal,
): Promise<FeatureFlagsSnapshot> {
  const controller = new AbortController();
  const abortRequest = () => controller.abort();
  const timeout = setTimeout(abortRequest, FEATURE_FLAGS_TIMEOUT_MS);
  querySignal?.addEventListener("abort", abortRequest, { once: true });

  let snapshot: FeatureFlagsSnapshot;
  try {
    snapshot = await api.get<FeatureFlagsSnapshot>("/api/feature-flags", {
      authenticated: false,
      signal: controller.signal,
    });
  } catch (error: unknown) {
    if (controller.signal.aborted && !querySignal?.aborted) {
      throw new Error(
        "Le chargement des fonctionnalités a dépassé le délai autorisé.",
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    querySignal?.removeEventListener("abort", abortRequest);
  }

  for (const key of FEATURE_FLAG_KEYS) {
    if (typeof snapshot.flags?.[key] !== "boolean") {
      throw new Error(`Invalid feature flag value: ${key}`);
    }
  }

  return snapshot;
}

export function useFeatureFlags() {
  return useQuery({
    queryKey: queryKeys.featureFlags.all,
    queryFn: ({ signal }) => fetchFeatureFlags(signal),
    staleTime: 10_000,
    refetchInterval: 30_000,
    retry: 1,
  });
}

export function useFeatureFlag(flag: FeatureFlag) {
  const query = useFeatureFlags();
  const usesFallback = query.isError && !query.data;

  return {
    enabled: query.data?.flags[flag] ?? FEATURE_FLAG_DEFAULTS[flag],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    usesFallback,
    retry: query.refetch,
  };
}
