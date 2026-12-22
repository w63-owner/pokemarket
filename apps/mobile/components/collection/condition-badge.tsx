import { View } from "react-native";
import { CONDITION_LABELS, type CardCondition } from "@deckdealr/shared";
import { Text } from "@/components/ui";
import { cn } from "@/lib/cn";

const CONDITION_CLASS: Record<CardCondition, string> = {
  MINT: "bg-emerald-100 dark:bg-emerald-900/30",
  NEAR_MINT: "bg-green-100 dark:bg-green-900/30",
  EXCELLENT: "bg-teal-100 dark:bg-teal-900/30",
  GOOD: "bg-sky-100 dark:bg-sky-900/30",
  LIGHT_PLAYED: "bg-amber-100 dark:bg-amber-900/30",
  PLAYED: "bg-orange-100 dark:bg-orange-900/30",
  POOR: "bg-red-100 dark:bg-red-900/30",
};

const CONDITION_TEXT: Record<CardCondition, string> = {
  MINT: "text-emerald-800 dark:text-emerald-400",
  NEAR_MINT: "text-green-800 dark:text-green-400",
  EXCELLENT: "text-teal-800 dark:text-teal-400",
  GOOD: "text-sky-800 dark:text-sky-400",
  LIGHT_PLAYED: "text-amber-800 dark:text-amber-400",
  PLAYED: "text-orange-800 dark:text-orange-400",
  POOR: "text-red-800 dark:text-red-400",
};

export function ConditionBadge({
  condition,
}: {
  condition: CardCondition | string;
}) {
  const cond = condition as CardCondition;
  const label = CONDITION_LABELS[cond] ?? condition;
  return (
    <View
      className={cn(
        "self-start rounded-full px-2.5 py-1",
        CONDITION_CLASS[cond] ?? "bg-secondary",
      )}
    >
      <Text
        className={cn(
          "text-xs font-medium",
          CONDITION_TEXT[cond] ?? "text-secondary-foreground",
        )}
      >
        {label}
      </Text>
    </View>
  );
}
