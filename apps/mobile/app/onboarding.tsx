import { useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
  View,
} from "react-native";
import { router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MotiView } from "moti";
import { Camera, ShieldCheck, Wallet as WalletIcon } from "lucide-react-native";

import { Button, Text } from "@/components/ui";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { haptic } from "@/lib/haptics";
import { duration, useReducedMotionSafe } from "@/lib/motion";
import { useThemeColors, type ThemeColorName } from "@/lib/theme-colors";

export const ONBOARDING_DONE_KEY = "deckdealr.onboarding.done";
/** @deprecated Legacy key — read once then migrate. */
export const LEGACY_ONBOARDING_DONE_KEY = "pokemarket.onboarding.done";

type SlideDef = {
  icon: typeof Camera;
  title: string;
  description: string;
  accent: ThemeColorName;
};

// Per-slide accent maps to a design token so light/dark variants stay
// consistent and the brand vs informational vs success semantics are
// preserved automatically.
const SLIDES: SlideDef[] = [
  {
    icon: Camera,
    title: "Vendez en quelques secondes",
    description:
      "Photographiez votre carte, l'IA reconnaît automatiquement le set, le numéro et la rareté pour préremplir votre annonce.",
    accent: "primary",
  },
  {
    icon: ShieldCheck,
    title: "Achats 100% sécurisés",
    description:
      "Votre paiement est conservé en escrow jusqu'à confirmation de la réception. Litiges gérés par notre équipe.",
    accent: "brandSecondary",
  },
  {
    icon: WalletIcon,
    title: "Recevez vos gains rapidement",
    description:
      "Virement automatique sur votre compte bancaire dès la confirmation de l'acheteur, en moins de 48h.",
    accent: "success",
  },
];

async function markOnboardingDone() {
  try {
    await AsyncStorage.setItem(ONBOARDING_DONE_KEY, "1");
  } catch {
    // ignore — onboarding will replay next launch, which is non-fatal
  }
}

export default function OnboardingScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const { width, height } = useWindowDimensions();
  const colors = useThemeColors();
  const reduceMotion = useReducedMotionSafe();
  const compact = height < 700;
  const slidePadding = width < 380 ? 24 : 32;
  const iconContainerSize = compact ? 104 : 128;
  const iconSize = compact ? 46 : 56;

  useEffect(() => {
    // Keep the active page aligned after rotation and browser resizes.
    scrollRef.current?.scrollTo({ x: width * index, animated: false });
  }, [index, width]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = event.nativeEvent.contentOffset.x;
      const next = Math.max(
        0,
        Math.min(SLIDES.length - 1, Math.round(x / Math.max(width, 1))),
      );
      if (next !== index) {
        setIndex(next);
        haptic("select");
      }
    },
    [index, width],
  );

  const goNext = useCallback(async () => {
    if (isLeaving) return;
    if (index < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({
        x: width * (index + 1),
        animated: !reduceMotion,
      });
      return;
    }
    setIsLeaving(true);
    haptic("success");
    await markOnboardingDone();
    router.replace("/(tabs)");
  }, [index, isLeaving, reduceMotion, width]);

  const skip = useCallback(async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    await markOnboardingDone();
    router.replace("/(tabs)");
  }, [isLeaving]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />

      <View className="flex-row items-center justify-between px-4 pt-2">
        <BrandWordmark />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Passer l'introduction"
          disabled={isLeaving}
          hitSlop={8}
          onPress={skip}
        >
          <Text variant="muted" className="text-sm">
            Passer
          </Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        testID="onboarding-pager"
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="flex-1"
      >
        {SLIDES.map((slide, i) => {
          const Icon = slide.icon;
          const accentColor = colors[slide.accent];
          // 0x1A = 10% alpha — keeps the soft halo behind the icon
          // visually identical to the previous hand-tuned hex.
          const accentTint = `${accentColor}1A`;
          return (
            <View
              key={slide.title}
              accessibilityElementsHidden={i !== index}
              importantForAccessibility={
                i === index ? "yes" : "no-hide-descendants"
              }
              style={{ width, paddingHorizontal: slidePadding }}
              className="items-center justify-center"
            >
              <MotiView
                from={
                  reduceMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.85 }
                }
                animate={{
                  opacity: reduceMotion || i === index ? 1 : 0.4,
                  scale: reduceMotion || i === index ? 1 : 0.9,
                }}
                transition={{
                  type: "timing",
                  duration: reduceMotion ? 0 : duration.normal,
                }}
                className={
                  compact
                    ? "mb-6 items-center justify-center rounded-full"
                    : "mb-10 items-center justify-center rounded-full"
                }
                style={{
                  width: iconContainerSize,
                  height: iconContainerSize,
                  backgroundColor: accentTint,
                }}
              >
                <Icon size={iconSize} color={accentColor} strokeWidth={1.5} />
              </MotiView>
              <Text variant="h2" className="mb-3 text-center">
                {slide.title}
              </Text>
              <Text variant="muted" className="text-center text-base">
                {slide.description}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      <View className="px-6 pb-6">
        <Text
          accessibilityLiveRegion="polite"
          className="mb-3 text-center text-sm font-medium text-muted-foreground"
        >
          Étape {index + 1} sur {SLIDES.length}
        </Text>
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          className={
            compact
              ? "mb-4 flex-row items-center justify-center gap-2"
              : "mb-6 flex-row items-center justify-center gap-2"
          }
        >
          {SLIDES.map((_, i) => (
            <MotiView
              key={i}
              animate={{
                width: i === index ? 24 : 8,
                opacity: i === index ? 1 : 0.4,
              }}
              transition={{
                type: "timing",
                duration: reduceMotion ? 0 : duration.fast,
              }}
              className="h-2 rounded-full bg-primary"
            />
          ))}
        </View>

        <Button
          accessibilityHint={
            index === SLIDES.length - 1
              ? "Ouvre l'application."
              : `Affiche l'étape ${index + 2} sur ${SLIDES.length}.`
          }
          disabled={isLeaving}
          onPress={goNext}
          size="lg"
        >
          {index === SLIDES.length - 1 ? "Commencer" : "Suivant"}
        </Button>
      </View>
    </SafeAreaView>
  );
}
