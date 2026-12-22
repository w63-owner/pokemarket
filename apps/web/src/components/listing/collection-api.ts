import {
  CARD_CONDITIONS,
  GRADING_COMPANIES,
  cardKeySchema,
  type CardCondition,
  type CollectionItemWrite,
  type CollectionSource,
  type GradingCompany,
  type CardmarketVariant,
} from "@deckdealr/shared";

export {
  addCollectionItem,
  fetchCollectionItem,
  fetchCollectionOwnership,
  fetchCollectionSummary,
  CollectionApiError,
} from "@/lib/collection-client";

export function redirectToLogin(next?: string) {
  const path =
    next ??
    (typeof window === "undefined"
      ? "/"
      : `${window.location.pathname}${window.location.search}`);
  const href =
    path === "/" ? "/auth" : `/auth?next=${encodeURIComponent(path)}`;
  window.location.href = href;
}

export function isCardCondition(
  value: string | null | undefined,
): value is CardCondition {
  return (
    typeof value === "string" &&
    (CARD_CONDITIONS as readonly string[]).includes(value)
  );
}

export function isGradingCompany(
  value: string | null | undefined,
): value is GradingCompany {
  return (
    typeof value === "string" &&
    (GRADING_COMPANIES as readonly string[]).includes(value)
  );
}

export function isCardVariant(
  value: string | null | undefined,
): value is CardmarketVariant {
  return value === "normal" || value === "holo";
}

export function parseCatalogCardKey(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const parsed = cardKeySchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function buildCollectionWritePayload(input: {
  cardKey: string;
  variant: CardmarketVariant;
  condition: CardCondition | null;
  isGraded: boolean;
  gradingCompany: GradingCompany | null;
  gradeNote: number | null;
  source: CollectionSource;
}): CollectionItemWrite {
  return {
    card_key: input.cardKey,
    variant: input.variant,
    condition: input.isGraded ? null : input.condition,
    is_graded: input.isGraded,
    grading_company: input.isGraded ? input.gradingCompany : null,
    grade_note: input.isGraded ? input.gradeNote : null,
    quantity: 1,
    source: input.source,
  };
}
