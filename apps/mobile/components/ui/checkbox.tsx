import {
  Pressable,
  View,
  type AccessibilityValue,
  type Insets,
} from "react-native";
import { Check } from "lucide-react-native";
import { cn } from "@/lib/cn";
import { useThemeColor } from "@/lib/theme-colors";

type Props = {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityValue?: AccessibilityValue;
  nativeID?: string;
  testID?: string;
  hitSlop?: Insets | number;
};

export function Checkbox({
  checked,
  onCheckedChange,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  accessibilityValue,
  nativeID,
  testID,
  hitSlop,
}: Props) {
  const primaryForeground = useThemeColor("primaryForeground");
  return (
    <Pressable
      disabled={disabled}
      onPress={() => onCheckedChange(!checked)}
      hitSlop={hitSlop ?? 14}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityValue={
        accessibilityValue ?? { text: checked ? "Coché" : "Non coché" }
      }
      nativeID={nativeID}
      testID={testID}
      className={cn(
        "h-12 w-12 items-center justify-center",
        disabled && "opacity-50",
      )}
    >
      <View
        className={cn(
          "h-5 w-5 items-center justify-center rounded border",
          checked ? "border-primary bg-primary" : "border-border bg-background",
        )}
      >
        {checked ? (
          <Check size={14} color={primaryForeground} strokeWidth={3} />
        ) : null}
      </View>
    </Pressable>
  );
}
