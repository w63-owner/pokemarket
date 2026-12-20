import type { FeedFilters } from "@deckdealr/shared";
import { usePendingFeedFiltersStore } from "./pending-feed-filters";

describe("pending feed filters store", () => {
  beforeEach(() => {
    usePendingFeedFiltersStore.setState({ pending: null });
  });

  it("consumes a saved search exactly once", () => {
    const filters = {
      q: "Pikachu",
      condition: "NM",
      price_max: 50,
    } satisfies FeedFilters;

    usePendingFeedFiltersStore.getState().setPending(filters);

    expect(usePendingFeedFiltersStore.getState().consume()).toEqual(filters);
    expect(usePendingFeedFiltersStore.getState().consume()).toBeNull();
    expect(usePendingFeedFiltersStore.getState().pending).toBeNull();
  });

  it("keeps the most recently selected saved search", () => {
    usePendingFeedFiltersStore.getState().setPending({ q: "Pikachu" });
    usePendingFeedFiltersStore.getState().setPending({ q: "Dracaufeu" });

    expect(usePendingFeedFiltersStore.getState().consume()).toEqual({
      q: "Dracaufeu",
    });
  });
});
