import { formatPrice, type CardmarketVariant } from "@deckdealr/shared";

export const HIDDEN_AMOUNT = "••• €";

export function formatCollectionAmount(
  value: number | null | undefined,
  hidden: boolean,
): string {
  if (hidden) return HIDDEN_AMOUNT;
  if (value == null) return "—";
  return formatPrice(value);
}

export function formatSignedAmount(
  value: number | null | undefined,
  hidden: boolean,
): string {
  if (hidden) return HIDDEN_AMOUNT;
  if (value == null) return "—";
  const abs = formatPrice(Math.abs(value));
  if (value > 0) return `+${abs}`;
  if (value < 0) return `−${abs}`;
  return abs;
}

export function formatPercent(value: number | null | undefined): string | null {
  if (value == null) return null;
  const abs = Math.abs(value).toFixed(1).replace(".", ",");
  if (value > 0) return `+${abs} %`;
  if (value < 0) return `−${abs} %`;
  return `${abs} %`;
}

export function formatQuoteDate(
  date: string | null | undefined,
): string | null {
  if (!date) return null;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function cardNumberLabel(
  localId: string | null | undefined,
  officialCount: number | null | undefined,
): string | null {
  if (!localId) return null;
  if (officialCount) return `${localId}/${officialCount}`;
  return localId;
}

export function variantLabel(variant: CardmarketVariant): string {
  return variant === "holo" ? "Holo" : "Normale";
}

export function pickDefaultVariant(
  available: CardmarketVariant[] | undefined,
): CardmarketVariant {
  if (!available || available.length === 0) return "normal";
  if (available.length === 1) return available[0] ?? "normal";
  if (available.includes("normal")) return "normal";
  return available[0] ?? "normal";
}

export function routeKeyForGroup(group: {
  card_key: string | null;
  group_key: string;
}): string {
  return group.card_key ?? group.group_key;
}
