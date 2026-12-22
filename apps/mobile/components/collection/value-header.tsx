import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Info } from "lucide-react-native";
import type {
  CollectionHistoryResponse,
  CollectionPeriod,
  CollectionTotalsDto,
} from "@deckdealr/shared";
import { Popover, Text } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";
import { ChangeBadge } from "./change-badge";
import {
  formatCollectionAmount,
  formatQuoteDate,
  formatSignedAmount,
} from "./format";
import { CollectionValueChart } from "./value-chart";

const PERIODS: { id: CollectionPeriod; label: string }[] = [
  { id: "30d", label: "30 j" },
  { id: "90d", label: "3 m" },
  { id: "1y", label: "1 an" },
  { id: "all", label: "Tout" },
];

type Props = {
  totals?: CollectionTotalsDto;
  hidden: boolean;
  period: CollectionPeriod;
  onPeriodChange: (period: CollectionPeriod) => void;
  history?: CollectionHistoryResponse;
  historyLoading?: boolean;
};

export function CollectionValueHeader({
  totals,
  hidden,
  period,
  onPeriodChange,
  history,
  historyLoading,
}: Props) {
  const [infoOpen, setInfoOpen] = useState(false);
  const muted = useThemeColor("mutedForeground");
  const quoteDate = formatQuoteDate(totals?.quote_date);

  return (
    <View className="gap-4 px-4 pt-4">
      <View>
        <Text variant="muted">Valeur estimée</Text>
        <Text
          className="font-heading text-4xl font-bold tabular-nums text-foreground"
          accessibilityLabel={
            hidden
              ? "Montant masqué"
              : `Valeur estimée ${formatCollectionAmount(totals?.estimated_value, false)}`
          }
        >
          {formatCollectionAmount(totals?.estimated_value ?? 0, hidden)}
        </Text>
        {totals?.change_7d_percent != null ||
        totals?.change_7d_amount != null ? (
          <View className="mt-1">
            <ChangeBadge
              amount={totals.change_7d_amount}
              percent={totals.change_7d_percent}
              hidden={hidden}
              suffix="· 7 jours"
            />
          </View>
        ) : null}
        <Pressable
          onPress={() => setInfoOpen(true)}
          className="mt-1 flex-row items-center gap-1"
          accessibilityRole="button"
          accessibilityLabel="Informations sur la cote"
        >
          <Text variant="caption">
            {quoteDate
              ? `Cotes Cardmarket du ${quoteDate}`
              : "Cotes Cardmarket"}
            {totals?.unpriced_count
              ? ` · ${totals.unpriced_count} carte${totals.unpriced_count > 1 ? "s" : ""} sans cote`
              : ""}
          </Text>
          <Info size={12} color={muted} />
        </Pressable>
      </View>

      <CollectionValueChart data={history} loading={historyLoading} />

      <View className="flex-row flex-wrap gap-2">
        {PERIODS.map((item) => {
          const available =
            !history || history.available_periods.includes(item.id);
          const active = period === item.id;
          return (
            <Pressable
              key={item.id}
              disabled={!available}
              onPress={() => onPeriodChange(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: !available }}
              className={
                active
                  ? "rounded-full bg-secondary px-3 py-1.5"
                  : "rounded-full border border-border px-3 py-1.5"
              }
              style={{ opacity: available ? 1 : 0.4 }}
            >
              <Text className="text-xs font-semibold">{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <Kpi label="Cartes" value={String(totals?.copy_count ?? 0)} />
        <Kpi
          label="Payé"
          value={
            totals?.paid_total != null
              ? formatCollectionAmount(totals.paid_total, hidden)
              : "—"
          }
          hint={
            totals &&
            totals.paid_copy_count > 0 &&
            totals.paid_copy_count < totals.copy_count
              ? `sur ${totals.paid_copy_count} cartes`
              : undefined
          }
        />
        <Kpi
          label="Plus-value"
          value={
            totals?.estimated_gain != null
              ? formatSignedAmount(totals.estimated_gain, hidden)
              : "—"
          }
          hint={
            totals?.paid_copy_count
              ? `sur ${totals.paid_copy_count} cartes`
              : undefined
          }
        />
        {totals?.most_valuable?.card?.name ? (
          <Kpi
            label="Plus précieuse"
            value={totals.most_valuable.card.name}
            hint={formatCollectionAmount(
              totals.most_valuable.line_value,
              hidden,
            )}
          />
        ) : null}
      </ScrollView>

      <Popover open={infoOpen} onOpenChange={setInfoOpen}>
        <Text variant="h4">Valeur estimée</Text>
        <Text variant="muted" className="mt-2">
          Estimation indicative fondée sur les cotes Cardmarket, sans valeur
          contractuelle. Une carte sans cote est exclue du total. Les cartes
          gradées sont valorisées à la cote brute Near Mint (valeur plancher),
          sauf si vous renseignez votre propre valeur.
        </Text>
      </Popover>
    </View>
  );
}

function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <View className="min-w-[120px] rounded-2xl border border-border bg-card px-3 py-2">
      <Text variant="caption">{label}</Text>
      <Text className="font-semibold tabular-nums" numberOfLines={1}>
        {value}
      </Text>
      {hint ? <Text variant="caption">{hint}</Text> : null}
    </View>
  );
}
