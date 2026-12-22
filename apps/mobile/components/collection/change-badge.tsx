import { View } from "react-native";
import { ArrowDownRight, ArrowUpRight } from "lucide-react-native";
import { Text } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";
import { formatPercent, formatSignedAmount } from "./format";

type Props = {
  amount?: number | null;
  percent?: number | null;
  hidden?: boolean;
  suffix?: string;
  compact?: boolean;
};

export function ChangeBadge({
  amount,
  percent,
  hidden = false,
  suffix,
  compact = false,
}: Props) {
  const success = useThemeColor("successText");
  const destructive = useThemeColor("destructiveText");
  const muted = useThemeColor("mutedForeground");

  const delta = amount ?? percent;
  if (delta == null) return null;

  const up = delta > 0;
  const down = delta < 0;
  const color = up ? success : down ? destructive : muted;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : null;
  const percentLabel = formatPercent(percent ?? null);
  const amountLabel =
    amount != null ? formatSignedAmount(amount, hidden) : null;

  const spoken = [
    up ? "en hausse" : down ? "en baisse" : "stable",
    percentLabel,
    suffix,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <View
      className="flex-row items-center gap-1"
      accessibilityRole="text"
      accessibilityLabel={spoken}
    >
      {Icon ? <Icon size={compact ? 12 : 14} color={color} /> : null}
      <Text
        className={compact ? "text-xs font-semibold" : "text-sm font-semibold"}
        style={{ color }}
      >
        {[amountLabel, percentLabel ? `(${percentLabel})` : null, suffix]
          .filter(Boolean)
          .join(" ")}
      </Text>
    </View>
  );
}
