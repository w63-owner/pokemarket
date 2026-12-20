import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { queryKeys } from "@deckdealr/shared";

import { toast } from "@/components/ui";
import { toggleFavoriteListing } from "@/lib/api/favorites";
import { useToggleFavorite } from "./use-favorites";

jest.mock("@/lib/api/favorites", () => ({
  fetchFavoriteListingIds: jest.fn(),
  fetchFavoriteListings: jest.fn(),
  toggleFavoriteListing: jest.fn(),
}));
jest.mock("@/components/ui", () => ({
  toast: { error: jest.fn() },
}));
jest.mock("@/lib/haptics", () => ({
  haptic: jest.fn(),
}));

const mockToggleFavoriteListing = jest.mocked(toggleFavoriteListing);

function createHarness(initialIds: string[]) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity, retry: false },
      mutations: { retry: false },
    },
  });
  client.setQueryData(queryKeys.favorites.listingIds(), initialIds);

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }

  return { client, Wrapper };
}

describe("useToggleFavorite", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("restores the optimistic state and reports a failed toggle", async () => {
    mockToggleFavoriteListing.mockRejectedValue(new Error("network"));
    const { client, Wrapper } = createHarness(["listing-1"]);
    const { result } = renderHook(() => useToggleFavorite(), {
      wrapper: Wrapper,
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          listingId: "listing-1",
          isFavorite: true,
        }),
      ).rejects.toThrow("network");
    });

    await waitFor(() => {
      expect(client.getQueryData(queryKeys.favorites.listingIds())).toEqual([
        "listing-1",
      ]);
    });
    expect(toast.error).toHaveBeenCalledWith(
      "Favori non modifié",
      "Vérifiez votre connexion puis réessayez.",
    );
  });
});
