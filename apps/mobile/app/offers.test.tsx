import { getOfferTimingLabel } from "./offers";

jest.mock("moti", () => ({ MotiView: "MotiView" }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  Stack: { Screen: "Stack.Screen" },
}));
jest.mock("expo-image", () => ({ Image: "Image" }));
jest.mock("@/hooks/use-auth", () => ({ useAuth: jest.fn() }));
jest.mock("@/hooks/use-realtime", () => ({
  subscription: jest.fn(),
  useRealtime: jest.fn(),
}));
jest.mock("@/lib/realtime/channels", () => ({
  channels: { offersDashboard: jest.fn() },
}));
jest.mock("@/lib/api/offers", () => ({
  acceptOffer: jest.fn(),
  cancelOffer: jest.fn(),
  fetchReceivedOffers: jest.fn(),
  fetchSentOffers: jest.fn(),
  rejectOffer: jest.fn(),
}));
jest.mock("@/components/ui", () => ({
  Avatar: "Avatar",
  Badge: "Badge",
  Button: "Button",
  Dialog: "Dialog",
  DialogDescription: "DialogDescription",
  DialogFooter: "DialogFooter",
  DialogHeader: "DialogHeader",
  DialogTitle: "DialogTitle",
  Skeleton: "Skeleton",
  Tabs: "Tabs",
  TabsContent: "TabsContent",
  TabsList: "TabsList",
  TabsTrigger: "TabsTrigger",
  Text: "Text",
  toast: { success: jest.fn(), error: jest.fn() },
}));
jest.mock("@/components/layout/mobile-header", () => ({
  MobileHeader: "MobileHeader",
}));
jest.mock("@/components/shared", () => ({
  AuthRequired: "AuthRequired",
  EmptyState: "EmptyState",
  ErrorState: "ErrorState",
}));
jest.mock("@/lib/motion", () => ({
  duration: { fast: 1 },
  fadeInUp: { from: {}, animate: {} },
  staggerDelay: jest.fn(() => 0),
}));
jest.mock("@/lib/haptics", () => ({ haptic: jest.fn() }));
jest.mock("@/lib/theme-colors", () => ({
  useThemeColors: jest.fn(() => ({
    mutedForeground: "#000",
    primaryForeground: "#fff",
    destructive: "#f00",
    foreground: "#000",
    destructiveForeground: "#fff",
  })),
}));

describe("offer timing labels", () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-20T10:00:00.000Z"));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it("uses the offer expiration timestamp when it exists", () => {
    expect(
      getOfferTimingLabel("PENDING", "2026-12-20T12:00:00.000Z"),
    ).toContain("Expiration");
  });

  it("does not invent a payment deadline after acceptance", () => {
    expect(getOfferTimingLabel("ACCEPTED", "2026-12-20T12:00:00.000Z")).toBe(
      "Délai de paiement non communiqué",
    );
  });

  it("hides missing or invalid pending expirations", () => {
    expect(getOfferTimingLabel("PENDING", null)).toBeNull();
    expect(getOfferTimingLabel("PENDING", "not-a-date")).toBeNull();
  });
});
