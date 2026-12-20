import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import * as mockReactNative from "react-native";
import type { Transaction } from "@deckdealr/shared";
import { TransactionActions } from "./transaction-actions";

const mockConfirmMutate = jest.fn();

jest.mock("@/hooks/use-transactions", () => ({
  useConfirmReception: () => ({
    mutate: mockConfirmMutate,
    isPending: false,
  }),
  useCreateDispute: () => ({ mutate: jest.fn(), isPending: false }),
  useShipOrder: () => ({ mutate: jest.fn(), isPending: false }),
}));

jest.mock("@/components/ui", () => ({
  ...(() => {
    const {
      Pressable: MockPressable,
      Text: MockText,
      TextInput: MockTextInput,
      View: MockView,
    } = mockReactNative;
    return {
      Button: ({
        children,
        onPress,
        disabled,
      }: {
        children?: React.ReactNode;
        onPress?: () => void;
        disabled?: boolean;
      }) => (
        <MockPressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onPress}
        >
          <MockText>{children}</MockText>
        </MockPressable>
      ),
      Input: MockTextInput,
      Label: MockText,
      Select: MockView,
      Sheet: ({
        open,
        children,
      }: {
        open: boolean;
        children?: React.ReactNode;
      }) => (open ? <MockView>{children}</MockView> : null),
      SheetScrollView: MockView,
      Text: MockText,
      Textarea: MockTextInput,
      toast: { success: jest.fn(), error: jest.fn() },
    };
  })(),
}));

jest.mock("moti", () => {
  const { View: MockView } = mockReactNative;
  return { MotiView: MockView };
});
jest.mock("lucide-react-native", () => {
  const { View: MockView } = mockReactNative;
  return {
    AlertTriangle: MockView,
    CheckCircle2: MockView,
    Package: MockView,
    Star: MockView,
    Truck: MockView,
  };
});
jest.mock("@/lib/motion", () => ({ spring: { bouncy: {} } }));
jest.mock("@/lib/theme-colors", () => ({
  useThemeColors: () => ({
    border: "#ccc",
    brandSecondary: "#00f",
    destructive: "#f00",
    destructiveForeground: "#fff",
    mutedForeground: "#777",
    primaryForeground: "#fff",
    success: "#0f0",
    warning: "#fa0",
  }),
}));

const transaction = {
  id: "20000000-0000-4000-8000-000000000001",
  buyer_id: "buyer-1",
  seller_id: "seller-1",
  listing_id: "listing-1",
  status: "SHIPPED",
} as unknown as Transaction;

function renderActions() {
  return render(
    <TransactionActions
      transaction={transaction}
      conversationId="conversation-1"
      listingId="listing-1"
      currentUserId="buyer-1"
      sellerId="seller-1"
      buyerId="buyer-1"
    />,
  );
}

function openOptionalReview(
  getAllByRole: ReturnType<typeof render>["getAllByRole"],
) {
  fireEvent.press(
    getAllByRole("button", { name: "Confirmer la réception" })[0],
  );
  fireEvent.press(
    getAllByRole("button", { name: "Confirmer la réception" })[1],
  );
}

beforeEach(() => {
  mockConfirmMutate.mockReset();
});

describe("TransactionActions reception flow", () => {
  it("confirms reception without requiring a rating", () => {
    const screen = renderActions();
    openOptionalReview(screen.getAllByRole);

    expect(screen.getByText("Avis optionnel")).toBeTruthy();
    fireEvent.press(
      screen.getByRole("button", { name: "Confirmer sans avis" }),
    );

    expect(mockConfirmMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        transactionId: transaction.id,
        rating: undefined,
        comment: null,
      }),
      expect.any(Object),
    );
  });

  it("submits a validated optional rating and comment", () => {
    const screen = renderActions();
    openOptionalReview(screen.getAllByRole);

    fireEvent.press(screen.getByLabelText("Note 4 sur 5"));
    fireEvent.changeText(
      screen.getByPlaceholderText("Partagez votre expérience…"),
      "Très bonne transaction",
    );
    fireEvent.press(
      screen.getByRole("button", {
        name: "Confirmer et publier l'avis",
      }),
    );

    expect(mockConfirmMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        rating: 4,
        comment: "Très bonne transaction",
      }),
      expect.any(Object),
    );
  });
});
