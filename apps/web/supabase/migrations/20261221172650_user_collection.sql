-- Private card collection ("Ma collection").
-- Owner-only RLS. Valuation is computed in application code from catalog pricing.

CREATE TABLE public.collection_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  auto_add_purchases BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  card_key TEXT REFERENCES public.tcgdex_cards(card_key) ON DELETE SET NULL,
  variant TEXT NOT NULL DEFAULT 'normal'
    CHECK (variant IN ('normal', 'holo')),
  condition TEXT
    CHECK (
      condition IS NULL
      OR condition IN (
        'MINT',
        'NEAR_MINT',
        'EXCELLENT',
        'GOOD',
        'LIGHT_PLAYED',
        'PLAYED',
        'POOR'
      )
    ),
  is_graded BOOLEAN NOT NULL DEFAULT false,
  grading_company TEXT
    CHECK (
      grading_company IS NULL
      OR grading_company IN ('PSA', 'PCA', 'BGS', 'CGC', 'SGC', 'ACE', 'OTHER')
    ),
  grade_note NUMERIC(3, 1)
    CHECK (grade_note IS NULL OR (grade_note >= 1 AND grade_note <= 10)),
  quantity INTEGER NOT NULL DEFAULT 1
    CHECK (quantity >= 1 AND quantity <= 99),
  purchase_price NUMERIC(10, 2)
    CHECK (purchase_price IS NULL OR purchase_price >= 0),
  purchase_date DATE,
  custom_value NUMERIC(10, 2)
    CHECK (custom_value IS NULL OR custom_value >= 0),
  note TEXT
    CHECK (note IS NULL OR char_length(note) <= 280),
  source TEXT NOT NULL
    CHECK (source IN ('search', 'set', 'scan', 'purchase', 'import')),
  status TEXT NOT NULL DEFAULT 'owned'
    CHECK (status IN ('owned', 'listed', 'sold', 'unidentified')),
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  unidentified_label TEXT
    CHECK (
      unidentified_label IS NULL
      OR char_length(btrim(unidentified_label)) BETWEEN 1 AND 140
    ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT collection_items_identified_or_label CHECK (
    (status = 'unidentified' AND card_key IS NULL)
    OR (status <> 'unidentified' AND card_key IS NOT NULL)
  ),
  CONSTRAINT collection_items_grade_consistency CHECK (
    (is_graded = false AND grading_company IS NULL AND grade_note IS NULL)
    OR (is_graded = true AND grading_company IS NOT NULL AND grade_note IS NOT NULL)
  ),
  CONSTRAINT collection_items_condition_when_raw CHECK (
    is_graded = true OR condition IS NOT NULL OR status = 'unidentified'
  )
);

CREATE UNIQUE INDEX uq_collection_items_purchase_tx
  ON public.collection_items (transaction_id)
  WHERE transaction_id IS NOT NULL;

CREATE UNIQUE INDEX uq_collection_items_listing
  ON public.collection_items (listing_id)
  WHERE listing_id IS NOT NULL;

CREATE INDEX idx_collection_items_user_status
  ON public.collection_items (user_id, status, created_at DESC);

CREATE INDEX idx_collection_items_user_card
  ON public.collection_items (user_id, card_key, variant);

CREATE INDEX idx_collection_items_card_key
  ON public.collection_items (card_key)
  WHERE card_key IS NOT NULL;

CREATE TRIGGER set_collection_preferences_updated_at
  BEFORE UPDATE ON public.collection_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_collection_items_updated_at
  BEFORE UPDATE ON public.collection_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.collection_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY collection_preferences_select_own
  ON public.collection_preferences
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_preferences_insert_own
  ON public.collection_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_preferences_update_own
  ON public.collection_preferences
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_items_select_own
  ON public.collection_items
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_items_insert_own
  ON public.collection_items
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_items_update_own
  ON public.collection_items
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_items_delete_own
  ON public.collection_items
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON TABLE public.collection_preferences FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.collection_items FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.collection_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_preferences TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_items TO service_role;

COMMENT ON TABLE public.collection_items IS
  'Private owned copies. Visible only to the owner. unidentified rows have no catalog key.';
COMMENT ON TABLE public.collection_preferences IS
  'Per-user collection settings. auto_add_purchases defaults to true.';

-- Split or mark a copy as listed. Quantity 3 becomes 2 owned + 1 listed.
CREATE OR REPLACE FUNCTION public.collection_attach_listing(
  p_item_id UUID,
  p_listing_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_item public.collection_items%ROWTYPE;
  v_listing public.listings%ROWTYPE;
  v_listed_id UUID;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_item
  FROM public.collection_items
  WHERE id = p_item_id
    AND user_id = (SELECT auth.uid())
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'collection item not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_item.status <> 'owned' THEN
    RAISE EXCEPTION 'collection item is not available to list' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = p_listing_id
    AND seller_id = (SELECT auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_item.quantity > 1 THEN
    UPDATE public.collection_items
    SET quantity = quantity - 1
    WHERE id = v_item.id;

    INSERT INTO public.collection_items (
      user_id, card_key, variant, condition, is_graded, grading_company,
      grade_note, quantity, purchase_price, purchase_date, custom_value, note,
      source, status, listing_id, transaction_id, unidentified_label
    ) VALUES (
      v_item.user_id, v_item.card_key, v_item.variant, v_item.condition,
      v_item.is_graded, v_item.grading_company, v_item.grade_note, 1,
      v_item.purchase_price, v_item.purchase_date, v_item.custom_value,
      v_item.note, v_item.source, 'listed', p_listing_id, v_item.transaction_id,
      v_item.unidentified_label
    )
    RETURNING id INTO v_listed_id;
  ELSE
    UPDATE public.collection_items
    SET status = 'listed', listing_id = p_listing_id
    WHERE id = v_item.id
    RETURNING id INTO v_listed_id;
  END IF;

  RETURN v_listed_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.collection_sync_listing_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.collection_items
    SET status = 'owned', listing_id = NULL
    WHERE listing_id = OLD.id
      AND status = 'listed';
    RETURN OLD;
  END IF;

  IF NEW.status = 'SOLD' AND (OLD.status IS DISTINCT FROM 'SOLD') THEN
    UPDATE public.collection_items
    SET status = 'sold'
    WHERE listing_id = NEW.id
      AND status = 'listed';
  ELSIF NEW.status IN ('ACTIVE', 'DRAFT') AND OLD.status = 'SOLD' THEN
    UPDATE public.collection_items
    SET status = 'listed'
    WHERE listing_id = NEW.id
      AND status = 'sold';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER collection_sync_listing_update
  AFTER UPDATE OF status ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.collection_sync_listing_status();

CREATE TRIGGER collection_sync_listing_delete
  AFTER DELETE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.collection_sync_listing_status();

CREATE OR REPLACE FUNCTION public.collection_sync_transaction_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'COMPLETED' AND (OLD.status IS DISTINCT FROM 'COMPLETED') THEN
    DELETE FROM public.collection_items
    WHERE listing_id = NEW.listing_id
      AND status IN ('listed', 'sold');
  ELSIF NEW.status IN ('CANCELLED', 'EXPIRED', 'REFUNDED')
    AND OLD.status IN ('SOLD', 'COMPLETED', 'SHIPPED', 'PAID', 'DISPUTED') THEN
    UPDATE public.collection_items
    SET status = 'owned', listing_id = NULL
    WHERE listing_id = NEW.listing_id
      AND status IN ('listed', 'sold');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER collection_sync_transaction_update
  AFTER UPDATE OF status ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.collection_sync_transaction_status();

REVOKE ALL ON FUNCTION public.collection_attach_listing(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collection_attach_listing(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.collection_attach_listing(UUID, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.collection_sync_listing_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.collection_sync_transaction_status() FROM PUBLIC, anon, authenticated;
