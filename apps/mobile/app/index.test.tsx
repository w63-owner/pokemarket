import { render, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Index from "./index";

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("./onboarding", () => ({
  ONBOARDING_DONE_KEY: "deckdealr.onboarding.done",
}));

jest.mock("expo-router", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    Redirect: ({ href }: { href: string }) => (
      <Text testID="redirect-target">{href}</Text>
    ),
  };
});

const getItem = AsyncStorage.getItem as jest.MockedFunction<
  typeof AsyncStorage.getItem
>;

describe("cold-start routing", () => {
  beforeEach(() => {
    getItem.mockReset();
  });

  it("keeps a stable busy shell before routing returning users", async () => {
    let resolveStorage: ((value: string | null) => void) | undefined;
    getItem.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveStorage = resolve;
        }),
    );

    const { getByRole, getByTestId, queryByTestId } = render(<Index />);

    expect(getByRole("progressbar").props.accessibilityState).toEqual({
      busy: true,
    });
    expect(queryByTestId("redirect-target")).toBeNull();

    resolveStorage?.("1");
    await waitFor(() => {
      expect(getByTestId("redirect-target")).toHaveTextContent("/(tabs)");
    });
  });

  it("routes first-time users to onboarding when storage fails", async () => {
    getItem.mockRejectedValue(new Error("storage unavailable"));

    const { getByTestId } = render(<Index />);

    await waitFor(() => {
      expect(getByTestId("redirect-target")).toHaveTextContent("/onboarding");
    });
  });
});
