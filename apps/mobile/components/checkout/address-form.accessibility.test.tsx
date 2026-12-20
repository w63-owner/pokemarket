import { render } from "@testing-library/react-native";
import type { TextInputProps } from "react-native";
import { AddressForm } from "./address-form";

jest.mock("@/lib/theme-colors", () => ({
  useThemeColors: () => ({ mutedForeground: "#666" }),
}));

jest.mock("@/components/ui", () => ({
  ...(() => {
    const { Pressable, Text, TextInput } =
      jest.requireActual<typeof import("react-native")>("react-native");

    return {
      Input: ({
        inputId,
        labelledBy,
        label,
        ...props
      }: TextInputProps & {
        inputId?: string;
        labelledBy?: string;
        label?: string;
      }) => (
        <TextInput
          nativeID={inputId}
          accessibilityLabel={label}
          accessibilityLabelledBy={labelledBy}
          {...props}
        />
      ),
      Label: ({ id, children }: { id?: string; children: React.ReactNode }) => (
        <Text nativeID={id}>{children}</Text>
      ),
      Select: ({
        accessibilityLabel,
        accessibilityHint,
        labelledBy,
      }: {
        accessibilityLabel?: string;
        accessibilityHint?: string;
        labelledBy?: string;
      }) => (
        <Pressable
          accessibilityRole="combobox"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          accessibilityLabelledBy={labelledBy}
        />
      ),
      Text,
    };
  })(),
}));

const props = {
  fullName: "",
  country: "FR" as const,
  addressLine: "",
  city: "",
  postcode: "",
  onFullNameChange: jest.fn(),
  onCountryChange: jest.fn(),
  onAddressLineChange: jest.fn(),
  onCityChange: jest.fn(),
  onPostcodeChange: jest.fn(),
};

describe("AddressForm accessibility", () => {
  it("names and marks every checkout field as required", () => {
    const { getByLabelText, getByRole } = render(<AddressForm {...props} />);

    for (const name of [
      "Nom complet du destinataire",
      "Adresse",
      "Code postal",
      "Ville",
    ]) {
      expect(getByLabelText(name).props["aria-required"]).toBe(true);
    }

    expect(getByRole("combobox", { name: "Pays" })).toHaveProp(
      "accessibilityHint",
      "Ouvre la liste des pays disponibles.",
    );
  });

  it("provides next/done keyboard actions for checkout completion", () => {
    const { getByLabelText } = render(<AddressForm {...props} />);

    expect(getByLabelText("Nom complet du destinataire")).toHaveProp(
      "returnKeyType",
      "next",
    );
    expect(getByLabelText("Code postal")).toHaveProp("returnKeyType", "next");
    expect(getByLabelText("Ville")).toHaveProp("returnKeyType", "done");
  });
});
