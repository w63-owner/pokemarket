import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { Text as MockText, View as MockView } from "react-native";
import type { FeedItem } from "@deckdealr/shared";

import { getCachedUserId } from "@/hooks/use-auth";
import { ListingCard } from "./listing-card";

const mockPush = jest.fn();

jest.mock("expo-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));
jest.mock("expo-image", () => ({
  Image: (props: object) => <MockView {...props} />,
}));
jest.mock("@/hooks/use-auth", () => ({
  getCachedUserId: jest.fn(),
}));
jest.mock("@/components/ui", () => ({
  Badge: ({ children }: { children: React.ReactNode }) => (
    <MockView>{children}</MockView>
  ),
  Text: ({
    children,
    variant: _variant,
    ...props
  }: {
    children: React.ReactNode;
    variant?: string;
  }) => <MockText {...props}>{children}</MockText>,
}));
jest.mock("@/lib/haptics", () => ({
  haptic: jest.fn(),
}));
jest.mock("@/lib/motion", () => ({
  spring: { bouncy: {}, gentle: {} },
  useReducedMotionSafe: () => true,
}));
jest.mock("@/lib/theme-colors", () => ({
  useThemeColor: () => "#6d28d9",
}));
jest.mock("react-native-reanimated", () => {
  return {
    __esModule: true,
    default: { View: MockView },
    useAnimatedStyle: () => ({}),
    useSharedValue: (value: number) => ({ value }),
    withSequence: (...values: unknown[]) => values.at(-1),
    withSpring: (value: number) => value,
  };
});

const mockGetCachedUserId = jest.mocked(getCachedUserId);

const item: FeedItem = {
  id: "listing-1",
  title: "Dracaufeu",
  cover_image_url: "https://example.com/card.jpg",
  display_price: 42,
  condition: "NEAR_MINT",
  card_series: "Écarlate et Violet",
  card_rarity: "Common",
  card_language: "FR",
  created_at: "2026-12-20T09:00:00.000Z",
  grade_note: 0,
  is_graded: false,
  seller_avatar_url: "https://example.com/avatar.jpg",
  seller_id: "seller-1",
  seller_username: "sacha",
};

describe("ListingCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses business labels instead of stored codes", () => {
    const { getByText } = render(<ListingCard item={item} />);

    expect(getByText("Near Mint")).toBeTruthy();
    expect(getByText("Commune")).toBeTruthy();
    expect(getByText("Français")).toBeTruthy();
  });

  it("sends signed-out favorite actions to login with a return path", () => {
    mockGetCachedUserId.mockReturnValue(null);
    const onToggleFavorite = jest.fn();
    const { getByRole } = render(
      <ListingCard item={item} onToggleFavorite={onToggleFavorite} />,
    );

    fireEvent.press(getByRole("button", { name: "Ajouter aux favoris" }), {
      stopPropagation: jest.fn(),
    });

    expect(mockPush).toHaveBeenCalledWith({
      pathname: "/(auth)/login",
      params: { returnTo: "/listing/listing-1" },
    });
    expect(onToggleFavorite).not.toHaveBeenCalled();
  });
});
