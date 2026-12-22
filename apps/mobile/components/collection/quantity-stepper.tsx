import { Pressable, View } from "react-native";
import { MotiView } from "moti";
import { Minus, Plus } from "lucide-react-native";
import { Text } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { spring, useReducedMotionSafe } from "@/lib/motion";
import { useThemeColor } from "@/lib/theme-colors";

type Props = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  cardName: string;
  disabled?: boolean;
};

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = 99,
  cardName,
  disabled = false,
}: Props) {
  const foreground = useThemeColor("foreground");
  const reduceMotion = useReducedMotionSafe();

  const bump = (next: number) => {
    if (disabled) return;
    const clamped = Math.max(min, Math.min(max, next));
    if (clamped === value) return;
    haptic("tap");
    onChange(clamped);
  };

  return (
    <MotiView
      from={reduceMotion ? { scale: 1 } : { scale: 0.92 }}
      animate={{ scale: 1 }}
      transition={spring.snappy}
      className="flex-row items-center rounded-full border border-border bg-card"
    >
      <Pressable
        onPress={() => bump(value - 1)}
        disabled={disabled || value <= min}
        accessibilityRole="button"
        accessibilityLabel={`Diminuer la quantité de ${cardName}`}
        className="h-11 w-11 items-center justify-center"
        hitSlop={4}
      >
        <Minus size={16} color={foreground} />
      </Pressable>
      <View className="min-w-8 items-center">
        <Text className="font-semibold tabular-nums">{value}</Text>
      </View>
      <Pressable
        onPress={() => bump(value + 1)}
        disabled={disabled || value >= max}
        accessibilityRole="button"
        accessibilityLabel={`Augmenter la quantité de ${cardName}`}
        className="h-11 w-11 items-center justify-center"
        hitSlop={4}
      >
        <Plus size={16} color={foreground} />
      </Pressable>
    </MotiView>
  );
}
