import { z } from "zod";
import { CARD_CONDITIONS, GRADING_COMPANIES } from "../constants";
import { cardKeySchema } from "../api-contracts";
import {
  COLLECTION_NOTE_MAX_LENGTH,
  COLLECTION_QUANTITY_MAX,
  COLLECTION_SOURCES,
} from "../lib/collection";

const moneySchema = z.number().nonnegative().max(1_000_000).nullable();

export const collectionItemWriteSchema = z
  .object({
    card_key: cardKeySchema.nullable(),
    variant: z.enum(["normal", "holo"]).default("normal"),
    condition: z.enum(CARD_CONDITIONS).nullable().optional(),
    is_graded: z.boolean().default(false),
    grading_company: z.enum(GRADING_COMPANIES).nullable().optional(),
    grade_note: z.number().min(1).max(10).nullable().optional(),
    quantity: z.number().int().min(1).max(COLLECTION_QUANTITY_MAX).default(1),
    purchase_price: moneySchema.optional(),
    purchase_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    custom_value: moneySchema.optional(),
    note: z
      .string()
      .trim()
      .max(COLLECTION_NOTE_MAX_LENGTH)
      .nullable()
      .optional(),
    source: z.enum(COLLECTION_SOURCES).default("search"),
    unidentified_label: z.string().trim().min(1).max(140).nullable().optional(),
  })
  .refine((data) => data.card_key != null || !!data.unidentified_label, {
    message: "Une carte catalogue ou un libellé à identifier est requis",
    path: ["card_key"],
  })
  .refine(
    (data) => {
      if (data.is_graded)
        return !!data.grading_company && data.grade_note != null;
      return data.card_key == null || !!data.condition;
    },
    {
      message: "État de la carte ou informations de gradation requises",
      path: ["condition"],
    },
  );

export const collectionItemPatchSchema = z.object({
  variant: z.enum(["normal", "holo"]).optional(),
  condition: z.enum(CARD_CONDITIONS).nullable().optional(),
  is_graded: z.boolean().optional(),
  grading_company: z.enum(GRADING_COMPANIES).nullable().optional(),
  grade_note: z.number().min(1).max(10).nullable().optional(),
  quantity: z.number().int().min(0).max(COLLECTION_QUANTITY_MAX).optional(),
  purchase_price: moneySchema.optional(),
  purchase_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  custom_value: moneySchema.optional(),
  note: z.string().trim().max(COLLECTION_NOTE_MAX_LENGTH).nullable().optional(),
  card_key: cardKeySchema.optional(),
});

export const collectionPreferencesSchema = z.object({
  auto_add_purchases: z.boolean(),
});

export const collectionListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  set: z.string().trim().max(80).optional(),
  rarity: z.string().trim().max(80).optional(),
  condition: z.enum(CARD_CONDITIONS).optional(),
  graded: z.enum(["true", "false"]).optional(),
  unidentified: z.enum(["true", "false"]).optional(),
  unpriced: z.enum(["true", "false"]).optional(),
  sort: z.enum(["value", "change", "recent", "name", "set"]).default("value"),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export type CollectionItemWrite = z.infer<typeof collectionItemWriteSchema>;
export type CollectionItemPatch = z.infer<typeof collectionItemPatchSchema>;
