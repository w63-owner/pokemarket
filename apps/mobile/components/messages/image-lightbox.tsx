import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  findNodeHandle,
  Modal,
  Pressable,
  View,
  type AccessibilityActionEvent,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  runOnJS,
  withTiming,
} from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react-native";
import { queryKeys } from "@deckdealr/shared";
import { getMessageAttachmentSignedUrl } from "@/lib/api/conversations";

const AnimatedImage = Animated.createAnimatedComponent(Image);

const MAX_SCALE = 4;
const MIN_SCALE = 1;

interface ImageLightboxProps {
  storagePath: string | null;
  onClose: () => void;
}

/**
 * Full-screen image viewer with pinch-to-zoom + pan, opened when a user
 * taps an image message. Re-reads the same React Query the bubble used,
 * so the signed URL is served straight from cache (no extra round-trip).
 */
export function ImageLightbox({ storagePath, onClose }: ImageLightboxProps) {
  const insets = useSafeAreaInsets();
  const open = !!storagePath;
  const closeRef = useRef<View>(null);
  const [zoomPercent, setZoomPercent] = useState(100);

  const { data: signedUrl, isLoading } = useQuery({
    queryKey: queryKeys.conversations.messageAttachment(storagePath ?? ""),
    queryFn: () => getMessageAttachmentSignedUrl(storagePath!),
    enabled: open,
    staleTime: 50 * 60 * 1000,
  });

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const reset = () => {
    scale.value = withTiming(1);
    savedScale.value = 1;
    translateX.value = withTiming(0);
    translateY.value = withTiming(0);
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
    setZoomPercent(100);
  };

  const setZoom = (nextScale: number) => {
    const clamped = Math.min(Math.max(nextScale, MIN_SCALE), MAX_SCALE);
    scale.value = withTiming(clamped);
    savedScale.value = clamped;
    if (clamped === MIN_SCALE) {
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
    }
    setZoomPercent(Math.round(clamped * 100));
  };

  // Reset zoom/pan whenever a new image is opened.
  useEffect(() => {
    if (open) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storagePath]);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      const next = savedScale.value * e.scale;
      scale.value = Math.min(Math.max(next, MIN_SCALE), MAX_SCALE);
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      runOnJS(setZoomPercent)(Math.round(scale.value * 100));
      if (scale.value <= MIN_SCALE) {
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const pan = Gesture.Pan()
    .minPointers(1)
    .onUpdate((e) => {
      if (scale.value <= MIN_SCALE) return;
      translateX.value = savedTranslateX.value + e.translationX;
      translateY.value = savedTranslateY.value + e.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > MIN_SCALE) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(setZoomPercent)(100);
      } else {
        scale.value = withTiming(2);
        savedScale.value = 2;
        runOnJS(setZoomPercent)(200);
      }
    });

  const composed = Gesture.Simultaneous(Gesture.Race(doubleTap, pan), pinch);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    switch (event.nativeEvent.actionName) {
      case "increment":
        setZoom(scale.value + 0.5);
        break;
      case "decrement":
        setZoom(scale.value - 0.5);
        break;
      case "resetZoom":
        reset();
        break;
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onShow={() => {
        const node = findNodeHandle(closeRef.current);
        if (node) AccessibilityInfo.setAccessibilityFocus(node);
      }}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View
          accessibilityViewIsModal
          importantForAccessibility="yes"
          className="flex-1 bg-black"
        >
          <Pressable
            ref={closeRef}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            style={{ top: insets.top + 8 }}
            className="absolute right-4 z-10 size-12 items-center justify-center rounded-full bg-white/15"
          >
            <X size={22} color="#fff" />
          </Pressable>

          {isLoading || !signedUrl ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator color="#fff" />
            </View>
          ) : (
            <GestureDetector gesture={composed}>
              <View className="flex-1 items-center justify-center">
                <AnimatedImage
                  source={{ uri: signedUrl }}
                  style={[{ width: "100%", height: "100%" }, animatedStyle]}
                  contentFit="contain"
                  transition={120}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={`Image en plein écran, zoom ${zoomPercent} pour cent`}
                  accessibilityHint="Pincez ou utilisez les actions et boutons de zoom"
                  accessibilityActions={[
                    { name: "increment", label: "Zoomer" },
                    { name: "decrement", label: "Dézoomer" },
                    { name: "resetZoom", label: "Réinitialiser le zoom" },
                  ]}
                  onAccessibilityAction={handleAccessibilityAction}
                />
              </View>
            </GestureDetector>
          )}

          {signedUrl ? (
            <View
              style={{ bottom: insets.bottom + 16 }}
              className="absolute inset-x-0 flex-row items-center justify-center gap-3"
            >
              <ZoomControl
                label="Dézoomer"
                onPress={() => setZoom(scale.value - 0.5)}
              >
                <ZoomOut size={22} color="#fff" />
              </ZoomControl>
              <ZoomControl label="Réinitialiser le zoom" onPress={reset}>
                <RotateCcw size={20} color="#fff" />
              </ZoomControl>
              <ZoomControl
                label="Zoomer"
                onPress={() => setZoom(scale.value + 0.5)}
              >
                <ZoomIn size={22} color="#fff" />
              </ZoomControl>
            </View>
          ) : null}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ZoomControl({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-12 items-center justify-center rounded-full bg-white/15"
    >
      {children}
    </Pressable>
  );
}
