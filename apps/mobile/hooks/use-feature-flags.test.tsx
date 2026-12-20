import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";
import {
  FEATURE_FLAGS,
  FEATURE_FLAG_KEYS,
  type FeatureFlagsSnapshot,
} from "@deckdealr/shared";
import { api } from "@/lib/api/client";
import { useFeatureFlag } from "./use-feature-flags";

jest.mock("@/lib/api/client", () => ({
  api: { get: jest.fn() },
}));

const mockApiGet = jest.mocked(api.get);

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

describe("useFeatureFlag", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses the validated remote value", async () => {
    const flags = Object.fromEntries(
      FEATURE_FLAG_KEYS.map((key) => [key, true]),
    ) as FeatureFlagsSnapshot["flags"];
    flags[FEATURE_FLAGS.FAVORITES] = false;
    mockApiGet.mockResolvedValue({
      flags,
      fetchedAt: "2026-12-20T09:00:00.000Z",
    });

    const { result } = renderHook(
      () => useFeatureFlag(FEATURE_FLAGS.FAVORITES),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.enabled).toBe(false);
    expect(result.current.usesFallback).toBe(false);
  });

  it("fails open after the request retry is exhausted", async () => {
    mockApiGet.mockRejectedValue(new Error("network unavailable"));

    const { result } = renderHook(() => useFeatureFlag(FEATURE_FLAGS.SELLING), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.enabled).toBe(true);
    expect(result.current.usesFallback).toBe(true);
    expect(result.current.error?.message).toBe("network unavailable");
    expect(mockApiGet).toHaveBeenCalledTimes(2);
  });
});
