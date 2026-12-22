import type { CardCondition } from "../constants";
import {
  parseTcgdexCardmarketPricing,
  type CardmarketVariant,
  type CardmarketVariantQuote,
} from "./cardmarket";

export const COLLECTION_SOURCES = [
  "search",
  "set",
  "scan",
  "purchase",
  "import",
] as const;

export type CollectionSource = (typeof COLLECTION_SOURCES)[number];

export const COLLECTION_STATUSES = [
  "owned",
  "listed",
  "sold",
  "unidentified",
] as const;

export type CollectionStatus = (typeof COLLECTION_STATUSES)[number];

/** Cardmarket trend is treated as Near Mint = 1.00. */
export const CONDITION_VALUE_MULTIPLIERS: Record<CardCondition, number> = {
  MINT: 1,
  NEAR_MINT: 1,
  EXCELLENT: 0.85,
  GOOD: 0.7,
  LIGHT_PLAYED: 0.6,
  PLAYED: 0.45,
  POOR: 0.25,
};

export const COLLECTION_VOLATILITY_THRESHOLD = 0.3;
export const COLLECTION_NOTE_MAX_LENGTH = 280;
export const COLLECTION_QUANTITY_MAX = 99;

export type CollectionQuoteInput = {
  customValue: number | null;
  isGraded: boolean;
  condition: CardCondition | null;
  variant: CardmarketVariant;
  pricing: unknown;
};

export type CollectionQuote = {
  unitValue: number | null;
  referenceQuote: number | null;
  source: "custom" | "trend" | "average" | "average30" | "unavailable";
  isFloorValue: boolean;
  isVolatile: boolean;
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function pickReferenceQuote(
  quote: CardmarketVariantQuote | null | undefined,
): { price: number; source: CollectionQuote["source"] } | null {
  if (!quote) return null;
  if (quote.trend != null) return { price: quote.trend, source: "trend" };
  if (quote.average != null) return { price: quote.average, source: "average" };
  if (quote.average30 != null) {
    return { price: quote.average30, source: "average30" };
  }
  return null;
}

export function isQuoteVolatile(
  quote: CardmarketVariantQuote | null | undefined,
): boolean {
  if (quote?.trend == null || quote.average30 == null || quote.average30 <= 0) {
    return false;
  }
  return (
    Math.abs(quote.trend - quote.average30) / quote.average30 >
    COLLECTION_VOLATILITY_THRESHOLD
  );
}

export function trendVsAverage30Percent(
  quote: CardmarketVariantQuote | null | undefined,
): number | null {
  if (quote?.trend == null || quote.average30 == null || quote.average30 <= 0) {
    return null;
  }
  return roundMoney(((quote.trend - quote.average30) / quote.average30) * 100);
}

export function quoteCollectionUnit(
  input: CollectionQuoteInput,
): CollectionQuote {
  if (input.customValue != null && input.customValue >= 0) {
    return {
      unitValue: roundMoney(input.customValue),
      referenceQuote: roundMoney(input.customValue),
      source: "custom",
      isFloorValue: false,
      isVolatile: false,
    };
  }

  const parsed = parseTcgdexCardmarketPricing(input.pricing);
  const variantQuote = parsed?.[input.variant] ?? null;
  const reference = pickReferenceQuote(variantQuote);

  if (!reference) {
    return {
      unitValue: null,
      referenceQuote: null,
      source: "unavailable",
      isFloorValue: input.isGraded,
      isVolatile: false,
    };
  }

  // Graded copies have no reliable multiplier in V1: floor = raw Near Mint quote.
  const multiplier = input.isGraded
    ? 1
    : CONDITION_VALUE_MULTIPLIERS[input.condition ?? "NEAR_MINT"];

  return {
    unitValue: roundMoney(reference.price * multiplier),
    referenceQuote: roundMoney(reference.price),
    source: reference.source,
    isFloorValue: input.isGraded,
    isVolatile: isQuoteVolatile(variantQuote),
  };
}

export function lineValue(
  unitValue: number | null,
  quantity: number,
): number | null {
  if (unitValue == null) return null;
  return roundMoney(unitValue * quantity);
}

export function estimatedGain(
  unitValue: number | null,
  purchasePrice: number | null,
  quantity: number,
): number | null {
  if (unitValue == null || purchasePrice == null) return null;
  return roundMoney((unitValue - purchasePrice) * quantity);
}

export function countsTowardCollectionValue(status: CollectionStatus): boolean {
  return status === "owned" || status === "listed";
}
