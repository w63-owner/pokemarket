import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { ImageIcon } from "lucide-react-native";
import type { CollectionGroupDto } from "@deckdealr/shared";
import { Badge, Text } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";
import { formatCollectionAmount } from "./format";

type Props = {
  group: CollectionGroupDto;
  hidden: boolean;
  onPress: () => void;
};

export function CollectionTile({ group, hidden, onPress }: Props) {
  const muted = useThemeColor("mutedForeground");
  const name =
    group.card?.name ??
    group.items[0]?.unidentified_label ??
    "Carte à identifier";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      className="flex-1 p-1.5"
    >
      <View className="overflow-hidden rounded-xl border border-border bg-card">
        <View className="aspect-[5/7] bg-muted">
          {group.card?.image_url ? (
            <Image
              source={{ uri: group.card.image_url }}
              style={{ width: "100%", height: "100%" }}
              contentFit="contain"
              transition={150}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <ImageIcon size={24} color={muted} />
            </View>
          )}
          {group.quantity > 1 ? (
            <View className="absolute left-1.5 top-1.5">
              <Badge variant="secondary">{`×${group.quantity}`}</Badge>
            </View>
          ) : null}
          {group.listed ? (
            <View className="absolute right-1.5 top-1.5">
              <Badge>En vente</Badge>
            </View>
          ) : null}
        </View>
        <View className="gap-0.5 p-2">
          <Text className="text-xs font-semibold" numberOfLines={1}>
            {name}
          </Text>
          <Text className="text-sm font-semibold tabular-nums text-foreground">
            {group.unpriced
              ? "Cote indisponible"
              : formatCollectionAmount(group.line_value, hidden)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
