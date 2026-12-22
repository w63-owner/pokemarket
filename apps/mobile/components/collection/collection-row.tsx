import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { ImageIcon } from "lucide-react-native";
import type { CollectionGroupDto } from "@deckdealr/shared";
import { Badge, Text } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";
import { ChangeBadge } from "./change-badge";
import { ConditionBadge } from "./condition-badge";
import {
  cardNumberLabel,
  formatCollectionAmount,
  variantLabel,
} from "./format";

type Props = {
  group: CollectionGroupDto;
  hidden: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

export function CollectionRow({ group, hidden, onPress, onLongPress }: Props) {
  const muted = useThemeColor("mutedForeground");
  const name =
    group.card?.name ??
    group.items[0]?.unidentified_label ??
    "Carte à identifier";
  const number = cardNumberLabel(
    group.card?.local_id,
    group.card?.set_official_count,
  );
  const subtitle = [group.card?.set_name, number].filter(Boolean).join(" · ");
  const conditionLabel =
    group.conditions.length > 1
      ? `${group.conditions.length} états`
      : group.conditions[0];

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${formatCollectionAmount(group.line_value, hidden)}`}
      className="min-h-24 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3 active:bg-muted/40"
    >
      <View className="h-[88px] w-[63px] overflow-hidden rounded-xl border border-border bg-muted">
        {group.card?.image_url ? (
          <Image
            source={{ uri: group.card.image_url }}
            style={{ width: "100%", height: "100%" }}
            contentFit="contain"
            transition={150}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <ImageIcon size={20} color={muted} />
          </View>
        )}
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-start justify-between gap-2">
          <Text className="min-w-0 flex-1 font-semibold" numberOfLines={1}>
            {name}
          </Text>
          <Text className="font-semibold tabular-nums text-foreground">
            {group.unpriced
              ? "Cote indisponible"
              : formatCollectionAmount(group.line_value, hidden)}
          </Text>
        </View>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
          {group.unidentified ? (
            <Badge variant="warning">À identifier</Badge>
          ) : null}
          {group.is_graded ? (
            <Badge variant="secondary">Gradée</Badge>
          ) : conditionLabel && group.conditions.length === 1 ? (
            <ConditionBadge condition={conditionLabel} />
          ) : conditionLabel ? (
            <Badge variant="outline">{conditionLabel}</Badge>
          ) : null}
          <Badge variant="secondary">{variantLabel(group.variant)}</Badge>
          {group.card?.language ? (
            <Text variant="caption">{group.card.language.toUpperCase()}</Text>
          ) : null}
          <Text variant="caption">×{group.quantity}</Text>
          {group.listed ? <Badge variant="default">En vente</Badge> : null}
          {group.items.some((item) => item.quote.isVolatile) ? (
            <Badge variant="warning">Cote volatile</Badge>
          ) : null}
          {group.items.some((item) => item.quote.isFloorValue) ? (
            <Badge variant="outline">Valeur plancher</Badge>
          ) : null}
        </View>
        {group.trend_30d_percent != null ? (
          <ChangeBadge
            percent={group.trend_30d_percent}
            suffix="sur 30 j"
            compact
          />
        ) : null}
      </View>
    </Pressable>
  );
}
