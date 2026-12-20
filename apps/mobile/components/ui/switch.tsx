import {
  Pressable,
  View,
  type AccessibilityValue,
  type Insets,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { cn } from "@/lib/cn";
import { haptics } from "@/lib/haptics";
import { spring, useReducedMotionSafe } from "@/lib/motion";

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

// Reanimated rejects the Moti `{ type: "spring", ... }` shape — strip the
// tag and reuse the spring.snappy numeric values verbatim so the toggle
// feel stays iso with the rest of the motion system.
const TOGGLE_SPRING = {
  stiffness: spring.snappy.stiffness,
  damping: spring.snappy.damping,
  mass: spring.snappy.mass,
};

export function Switch({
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
  const reduceMotion = useReducedMotionSafe();
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: reduceMotion
          ? checked
            ? 22
            : 2
          : withSpring(checked ? 22 : 2, TOGGLE_SPRING),
      },
    ],
  }));

  const handlePress = () => {
    // Mirror the audio-haptic Apple plays on a UISwitch toggle. `disabled`
    // short-circuits via the `Pressable disabled` prop so we never reach
    // here when the switch is inert.
    haptics.selection();
    onCheckedChange(!checked);
  };

  return (
    <Pressable
      disabled={disabled}
      onPress={handlePress}
      hitSlop={hitSlop ?? { top: 10, bottom: 10 }}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityValue={
        accessibilityValue ?? { text: checked ? "Activé" : "Désactivé" }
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
          "h-7 w-12 justify-center rounded-full px-0.5",
          checked ? "bg-primary" : "bg-muted",
        )}
      >
        <Animated.View
          style={thumbStyle}
          className="h-6 w-6 rounded-full bg-white shadow"
        />
      </View>
    </Pressable>
  );
}
