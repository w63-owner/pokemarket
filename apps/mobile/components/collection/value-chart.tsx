import { useMemo } from "react";
import { View, useWindowDimensions } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import type { CollectionHistoryResponse } from "@deckdealr/shared";
import { Skeleton, Text } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";
import { formatQuoteDate } from "./format";

type Props = {
  data?: CollectionHistoryResponse;
  loading?: boolean;
};

const CHART_HEIGHT = 120;

export function CollectionValueChart({ data, loading }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const stroke = useThemeColor("chart2");
  const width = Math.max(240, screenWidth - 48);

  if (loading) {
    return <Skeleton className="h-32 w-full rounded-2xl" />;
  }

  if (!data || data.history_status !== "ready" || data.points.length < 2) {
    return (
      <View
        className="h-32 items-center justify-center rounded-2xl border border-dashed border-border px-4"
        accessibilityRole="image"
        accessibilityLabel="Le graphique se construit. Revenez dans quelques jours."
      >
        <View className="mb-2 h-px w-full border-t border-dashed border-muted-foreground/40" />
        <Text variant="muted" className="text-center">
          Le graphique se construit. Revenez dans quelques jours.
        </Text>
      </View>
    );
  }

  return <ReadyChart points={data.points} width={width} stroke={stroke} />;
}

function ReadyChart({
  points,
  width,
  stroke,
}: {
  points: { date: string; value: number }[];
  width: number;
  stroke: string;
}) {
  const padding = { top: 8, right: 4, bottom: 8, left: 4 };
  const { areaPath, linePath } = useMemo(() => {
    const values = points.map((p) => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(max - min, 1);
    const innerW = width - padding.left - padding.right;
    const innerH = CHART_HEIGHT - padding.top - padding.bottom;
    const step = points.length > 1 ? innerW / (points.length - 1) : 0;
    const xy = points.map((p, i) => {
      const x = padding.left + i * step;
      const y = padding.top + (1 - (p.value - min) / range) * innerH;
      return { x, y };
    });
    const line = xy
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");
    const last = xy[xy.length - 1];
    const first = xy[0];
    const area = `${line} L ${last?.x ?? 0} ${CHART_HEIGHT} L ${first?.x ?? 0} ${CHART_HEIGHT} Z`;
    return { areaPath: area, linePath: line };
  }, [padding.bottom, padding.left, padding.right, padding.top, points, width]);

  const start = formatQuoteDate(points[0]?.date) ?? "";
  const end = formatQuoteDate(points[points.length - 1]?.date) ?? "";
  const firstValue = points[0]?.value ?? 0;
  const lastValue = points[points.length - 1]?.value ?? 0;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Évolution de la valeur estimée du ${start} au ${end}, de ${firstValue.toFixed(0)} à ${lastValue.toFixed(0)} euros`}
    >
      <Svg width={width} height={CHART_HEIGHT}>
        <Defs>
          <LinearGradient id="collectionFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity="0.3" />
            <Stop offset="1" stopColor={stroke} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={areaPath} fill="url(#collectionFill)" />
        <Path d={linePath} stroke={stroke} strokeWidth={2} fill="none" />
      </Svg>
      <View className="mt-1 flex-row justify-between">
        <Text variant="caption">{start}</Text>
        <Text variant="caption">{end}</Text>
      </View>
    </View>
  );
}
