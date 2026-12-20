import { forwardRef, useCallback, useEffect, useId } from "react";
import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import {
  AccessibilityInfo,
  Platform,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { cn } from "@/lib/cn";
import { duration, useReducedMotionSafe } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme-colors";
import { useIsInsideSheet } from "./sheet";
import { Text } from "./text";

export type InputProps = TextInputProps & {
  error?: boolean;
  /** Accessible name used on both iOS and Android. */
  label?: string;
  /** `nativeID` of a visible Label, primarily used by Android. */
  labelledBy?: string;
  /** Visible supporting copy, also exposed as the input's accessibility hint. */
  hint?: string;
  /** Visible validation message announced when it changes. */
  errorMessage?: string;
  /** Stable native identifier for UI automation and label association. */
  inputId?: string;
  hintId?: string;
  errorId?: string;
  /** Override automatic bottom-sheet input detection when necessary. */
  withinSheet?: boolean;
};

// `duration.fast` is expressed in milliseconds by the mobile motion module
// (vs. seconds on web) — Reanimated `withTiming` takes ms natively.
const FOCUS_DURATION = duration.fast;

export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    className,
    error,
    label,
    labelledBy,
    hint,
    errorMessage,
    inputId,
    hintId,
    errorId,
    withinSheet,
    placeholderTextColor,
    onFocus,
    onBlur,
    editable,
    nativeID,
    accessibilityLabel,
    accessibilityHint,
    accessibilityLabelledBy,
    accessibilityState,
    ...rest
  },
  ref,
) {
  const generatedId = useId().replace(/:/g, "");
  const palette = useThemeColors();
  const reduceMotion = useReducedMotionSafe();
  const focus = useSharedValue(0);
  const isInsideSheet = useIsInsideSheet();
  const useBottomSheetInput = withinSheet ?? isInsideSheet;
  const resolvedInputId = inputId ?? nativeID ?? `${generatedId}-input`;
  const resolvedHintId = hintId ?? `${resolvedInputId}-hint`;
  const resolvedErrorId = errorId ?? `${resolvedInputId}-error`;
  const invalid = !!error || !!errorMessage;
  const describedText = [hint, errorMessage].filter(Boolean).join(". ");
  const describedBy = [
    hint ? resolvedHintId : undefined,
    errorMessage ? resolvedErrorId : undefined,
  ]
    .filter((id): id is string => !!id)
    .join(" ");

  useEffect(() => {
    if (errorMessage && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(errorMessage);
    }
  }, [errorMessage]);

  const setBottomSheetRef = useCallback(
    (instance: TextInput | null | undefined) => {
      const normalizedInstance = instance ?? null;
      if (typeof ref === "function") {
        ref(normalizedInstance);
      } else if (ref) {
        ref.current = normalizedInstance;
      }
    },
    [ref],
  );

  // Use `Parameters<NonNullable<...>>` to defer to RN's own (0.81 +) typing
  // for `onFocus` / `onBlur` — the canonical `FocusEvent` / `BlurEvent`
  // shapes diverge from the legacy `NativeSyntheticEvent<TextInputFocusEventData>`,
  // so deriving from the prop type keeps us forward-compatible.
  type FocusHandler = NonNullable<TextInputProps["onFocus"]>;
  type BlurHandler = NonNullable<TextInputProps["onBlur"]>;

  const handleFocus = useCallback<FocusHandler>(
    (event) => {
      focus.value = withTiming(1, {
        duration: reduceMotion ? 0 : FOCUS_DURATION,
        easing: Easing.out(Easing.cubic),
      });
      onFocus?.(event);
    },
    [focus, onFocus, reduceMotion],
  );

  const handleBlur = useCallback<BlurHandler>(
    (event) => {
      focus.value = withTiming(0, {
        duration: reduceMotion ? 0 : FOCUS_DURATION,
        easing: Easing.in(Easing.cubic),
      });
      onBlur?.(event);
    },
    [focus, onBlur, reduceMotion],
  );

  // When `error` is set the border stays destructive in both states so the
  // animated interpolation collapses to a single colour. Otherwise it
  // crossfades between the resting `border` and the focused `ring`.
  const restingColor = invalid ? palette.destructive : palette.border;
  const activeColor = invalid ? palette.destructive : palette.ring;

  const animatedStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focus.value,
      [0, 1],
      [restingColor, activeColor],
    ),
  }));

  const accessibilityProps = {
    nativeID: resolvedInputId,
    accessibilityLabel: accessibilityLabel ?? label,
    accessibilityHint: accessibilityHint ?? (describedText || undefined),
    accessibilityLabelledBy: accessibilityLabelledBy ?? labelledBy,
    accessibilityState: {
      ...accessibilityState,
      disabled: editable === false || accessibilityState?.disabled,
    },
  } satisfies Pick<
    TextInputProps,
    | "nativeID"
    | "accessibilityLabel"
    | "accessibilityHint"
    | "accessibilityLabelledBy"
    | "accessibilityState"
  >;

  const inputClassName = cn(
    "flex-1 px-4 text-base text-foreground",
    editable === false && "opacity-60",
    className as string,
  );

  return (
    <View className="gap-1.5">
      <Animated.View
        style={animatedStyle}
        className="h-12 flex-row items-center rounded-xl border border-border bg-background"
      >
        {useBottomSheetInput ? (
          <BottomSheetTextInput
            ref={setBottomSheetRef}
            editable={editable}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholderTextColor={
              placeholderTextColor ?? palette.mutedForeground
            }
            className={inputClassName}
            aria-describedby={describedBy || undefined}
            aria-invalid={invalid}
            {...accessibilityProps}
            {...rest}
          />
        ) : (
          <TextInput
            ref={ref}
            editable={editable}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholderTextColor={
              placeholderTextColor ?? palette.mutedForeground
            }
            className={inputClassName}
            aria-describedby={describedBy || undefined}
            aria-invalid={invalid}
            {...accessibilityProps}
            {...rest}
          />
        )}
      </Animated.View>
      {hint ? (
        <Text nativeID={resolvedHintId} variant="caption">
          {hint}
        </Text>
      ) : null}
      {errorMessage ? (
        <Text
          nativeID={resolvedErrorId}
          className="text-sm text-destructive"
          accessibilityLiveRegion="polite"
        >
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
});
