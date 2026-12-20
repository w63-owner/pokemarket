import { fireEvent, render, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

import OnboardingScreen, { ONBOARDING_DONE_KEY } from "./onboarding";

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
  Stack: { Screen: () => null },
}));

jest.mock("moti", () => {
  const { View } = jest.requireActual("react-native");
  return {
    MotiView: ({
      animate: _animate,
      from: _from,
      transition: _transition,
      ...props
    }: Record<string, unknown>) => <View {...props} />,
  };
});

jest.mock("@/components/layout/brand-wordmark", () => ({
  BrandWordmark: () => null,
}));

jest.mock("@/components/ui", () => {
  const { Pressable, Text: NativeText } = jest.requireActual("react-native");
  return {
    Button: ({
      children,
      leftIcon: _leftIcon,
      rightIcon: _rightIcon,
      size: _size,
      variant: _variant,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) => (
      <Pressable accessibilityRole="button" {...props}>
        <NativeText>{children}</NativeText>
      </Pressable>
    ),
    Text: ({
      children,
      variant: _variant,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) => (
      <NativeText {...props}>{children}</NativeText>
    ),
  };
});

jest.mock("@/lib/haptics", () => ({ haptic: jest.fn() }));

jest.mock("@/lib/motion", () => ({
  duration: { fast: 200, normal: 350 },
  useReducedMotionSafe: () => true,
}));

jest.mock("@/lib/theme-colors", () => ({
  useThemeColors: () => ({
    primary: "#111111",
    brandSecondary: "#222222",
    success: "#333333",
  }),
}));

const setItem = AsyncStorage.setItem as jest.MockedFunction<
  typeof AsyncStorage.setItem
>;
const replace = router.replace as jest.MockedFunction<typeof router.replace>;
const haptic = jest.requireMock("@/lib/haptics").haptic as jest.Mock;

describe("onboarding navigation", () => {
  beforeEach(() => {
    replace.mockReset();
    haptic.mockReset();
    setItem.mockReset();
    setItem.mockResolvedValue();
  });

  it("announces progress and updates it after a responsive page scroll", () => {
    const { getByText, getByTestId } = render(<OnboardingScreen />);
    const pager = getByTestId("onboarding-pager");

    expect(getByText("Étape 1 sur 3")).toBeTruthy();

    fireEvent.scroll(pager, {
      nativeEvent: { contentOffset: { x: 10_000, y: 0 } },
    });

    expect(getByText("Étape 3 sur 3")).toBeTruthy();
    expect(haptic).toHaveBeenCalledWith("select");
  });

  it("persists completion before skipping to the tabs", async () => {
    const { getByRole } = render(<OnboardingScreen />);

    fireEvent.press(getByRole("button", { name: "Passer l'introduction" }));

    await waitFor(() => {
      expect(setItem).toHaveBeenCalledWith(ONBOARDING_DONE_KEY, "1");
      expect(replace).toHaveBeenCalledWith("/(tabs)");
    });
  });
});
