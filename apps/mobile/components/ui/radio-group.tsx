import { createContext, useContext } from "react";
import { Pressable, View } from "react-native";
import { cn } from "@/lib/cn";

type RadioContextValue = {
  value: string;
  onValueChange: (next: string) => void;
  disabled?: boolean;
};

const RadioContext = createContext<RadioContextValue | null>(null);

export function RadioGroup({
  value,
  onValueChange,
  children,
  className,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  nativeID,
}: {
  value: string;
  onValueChange: (next: string) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  nativeID?: string;
}) {
  return (
    <RadioContext.Provider value={{ value, onValueChange, disabled }}>
      <View
        nativeID={nativeID}
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !!disabled }}
        className={cn("gap-2", className)}
      >
        {children}
      </View>
    </RadioContext.Provider>
  );
}

export function RadioGroupItem({
  value,
  children,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  nativeID,
  testID,
}: {
  value: string;
  children?: React.ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  nativeID?: string;
  testID?: string;
}) {
  const ctx = useContext(RadioContext);
  if (!ctx) throw new Error("RadioGroupItem must be inside RadioGroup");
  const selected = ctx.value === value;
  const isDisabled = !!ctx.disabled || !!disabled;
  return (
    <Pressable
      onPress={() => ctx.onValueChange(value)}
      disabled={isDisabled}
      nativeID={nativeID}
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected, checked: selected, disabled: isDisabled }}
      accessibilityValue={{
        text: selected ? "Sélectionné" : "Non sélectionné",
      }}
      className={cn(
        "min-h-12 flex-row items-center gap-3",
        isDisabled && "opacity-50",
      )}
    >
      <View
        className={cn(
          "h-5 w-5 items-center justify-center rounded-full border",
          selected ? "border-primary" : "border-border",
        )}
      >
        {selected ? (
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
        ) : null}
      </View>
      {children}
    </Pressable>
  );
}
