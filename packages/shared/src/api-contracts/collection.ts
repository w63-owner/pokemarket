import type { CardCondition } from "../constants";
import type { CardmarketVariant } from "../lib/cardmarket";
import type {
  CollectionQuote,
  CollectionSource,
  CollectionStatus,
} from "../lib/collection";

export type CollectionPeriod = "30d" | "90d" | "1y" | "all";

export type CollectionHistoryStatus = "empty" | "single" | "ready";

export type CollectionCardRef = {
  card_key: string;
  name: string;
  set_id: string | null;
  set_name: string | null;
  series_name: string | null;
  local_id: string | null;
  set_official_count: number | null;
  rarity: string | null;
  language: string;
  image_url: string | null;
};

export type CollectionItemDto = {
  id: string;
  card_key: string | null;
  variant: CardmarketVariant;
  condition: CardCondition | null;
  is_graded: boolean;
  grading_company: string | null;
  grade_note: number | null;
  quantity: number;
  purchase_price: number | null;
  purchase_date: string | null;
  custom_value: number | null;
  note: string | null;
  source: CollectionSource;
  status: CollectionStatus;
  listing_id: string | null;
  transaction_id: string | null;
  unidentified_label: string | null;
  created_at: string;
  updated_at: string;
  card: CollectionCardRef | null;
  quote: CollectionQuote;
  unit_value: number | null;
  line_value: number | null;
  estimated_gain: number | null;
  trend_30d_percent: number | null;
};

export type CollectionGroupDto = {
  group_key: string;
  card_key: string | null;
  variant: CardmarketVariant;
  card: CollectionCardRef | null;
  quantity: number;
  line_value: number | null;
  unit_value: number | null;
  trend_30d_percent: number | null;
  conditions: CardCondition[];
  is_graded: boolean;
  listed: boolean;
  unidentified: boolean;
  unpriced: boolean;
  items: CollectionItemDto[];
};

export type CollectionTotalsDto = {
  estimated_value: number;
  copy_count: number;
  group_count: number;
  paid_total: number | null;
  paid_copy_count: number;
  estimated_gain: number | null;
  unpriced_count: number;
  unidentified_count: number;
  most_valuable: CollectionGroupDto | null;
  quote_date: string | null;
  change_7d_amount: number | null;
  change_7d_percent: number | null;
};

export type CollectionListResponse = {
  groups: CollectionGroupDto[];
  totals: CollectionTotalsDto;
  next_cursor: string | null;
};

export type CollectionSummaryResponse = {
  has_collection: boolean;
  totals: CollectionTotalsDto;
  sparkline: Array<{ date: string; value: number }>;
};

export type CollectionHistoryResponse = {
  period: CollectionPeriod;
  available_periods: CollectionPeriod[];
  history_status: CollectionHistoryStatus;
  points: Array<{ date: string; value: number }>;
  quote_date: string | null;
};

export type CollectionOwnershipResponse = {
  owned: boolean;
  quantity: number;
  group_key: string | null;
};

export type CollectionPreferencesResponse = {
  auto_add_purchases: boolean;
};

export type CollectionSearchHit = CollectionCardRef & {
  available_variants: CardmarketVariant[];
  quote_normal: number | null;
  quote_holo: number | null;
  owned_quantity: number;
};

export type CollectionSearchResponse = {
  results: CollectionSearchHit[];
};

export type CollectionSetSummary = {
  id: string;
  name: string;
  series_id: string | null;
  series_name: string | null;
  logo: string | null;
  official_count: number | null;
  owned_count: number;
};

export type CollectionSetsResponse = {
  series: Array<{
    id: string;
    name: string;
    sets: CollectionSetSummary[];
  }>;
};

export type CollectionSetCard = CollectionCardRef & {
  available_variants: CardmarketVariant[];
  owned_quantity: number;
  item_ids: string[];
};

export type CollectionSetDetailResponse = {
  set: CollectionSetSummary;
  cards: CollectionSetCard[];
  missing_for_sale_count: number;
};

export type CollectionMutationResponse = {
  item: CollectionItemDto;
  merged: boolean;
};
