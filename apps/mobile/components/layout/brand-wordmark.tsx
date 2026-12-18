import { Text, View } from "react-native";
import { Image } from "expo-image";

import { cn } from "@/lib/cn";

type BrandWordmarkProps = {
  variant?: "header" | "display";
};

export function BrandWordmark({ variant = "header" }: BrandWordmarkProps) {
  const imageSize = variant === "display" ? 56 : 30;
  const typography =
    variant === "display"
      ? "font-display text-4xl leading-[48px] tracking-tight"
      : "font-heading text-xl";

  return (
    <View
      accessible
      accessibilityLabel="TheDeckDealr"
      className="flex-row items-center gap-2"
    >
      <Image
        source={require("../../assets/brand-mark.png")}
        style={{ width: imageSize, height: imageSize }}
        contentFit="contain"
        accessible={false}
      />
      <Text
        accessibilityElementsHidden
        className={cn(typography, "pr-1 text-foreground")}
      >
        TheDeck
        <Text className={cn(typography, "text-brand")}>Dealr</Text>
      </Text>
    </View>
  );
}
