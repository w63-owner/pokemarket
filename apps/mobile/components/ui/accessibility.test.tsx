import { fireEvent, render } from "@testing-library/react-native";
import { Text } from "react-native";
import { RadioGroup, RadioGroupItem } from "./radio-group";

describe("accessible UI primitives", () => {
  it("exposes radio-group roles, state, and interaction", () => {
    const onValueChange = jest.fn();
    const { getByLabelText, getByRole } = render(
      <RadioGroup
        value="standard"
        onValueChange={onValueChange}
        accessibilityLabel="Mode de livraison"
      >
        <RadioGroupItem value="standard">
          <Text>Standard</Text>
        </RadioGroupItem>
        <RadioGroupItem value="express">
          <Text>Express</Text>
        </RadioGroupItem>
      </RadioGroup>,
    );

    expect(getByLabelText("Mode de livraison").props.accessibilityRole).toBe(
      "radiogroup",
    );
    expect(
      getByRole("radio", { name: "Standard" }).props.accessibilityState,
    ).toEqual({
      checked: true,
      selected: true,
      disabled: false,
    });

    fireEvent.press(getByRole("radio", { name: "Express" }));
    expect(onValueChange).toHaveBeenCalledWith("express");
  });

  it("prevents interaction when the group is disabled", () => {
    const onValueChange = jest.fn();
    const { getByRole } = render(
      <RadioGroup value="standard" onValueChange={onValueChange} disabled>
        <RadioGroupItem value="express">
          <Text>Express</Text>
        </RadioGroupItem>
      </RadioGroup>,
    );

    const option = getByRole("radio", { name: "Express" });
    expect(option).toBeDisabled();
    fireEvent.press(option);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
