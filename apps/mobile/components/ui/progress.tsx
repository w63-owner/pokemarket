import { View, type AccessibilityValue } from "react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { cn } from "@/lib/cn";
import { duration, useReducedMotionSafe } from "@/lib/motion";

export function Progress({
  value,
  className,
  accessibilityLabel,
  accessibilityHint,
  accessibilityValue,
  nativeID,
  testID,
}: {
  /** 0..100 */
  value: number;
  className?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityValue?: AccessibilityValue;
  nativeID?: string;
  testID?: string;
}) {
  const reduceMotion = useReducedMotionSafe();
  const clampedValue = Math.max(0, Math.min(100, value));
  const fillStyle = useAnimatedStyle(() => ({
    width: reduceMotion
      ? `${clampedValue}%`
      : withTiming(`${clampedValue}%`, {
          duration: duration.normal,
        }),
  }));

  return (
    <View
      nativeID={nativeID}
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: clampedValue,
        ...accessibilityValue,
      }}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <Animated.View
        style={fillStyle}
        className="h-full rounded-full bg-primary"
      />
    </View>
  );
}
