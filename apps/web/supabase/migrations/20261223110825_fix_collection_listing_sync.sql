-- Keep collection copies usable after a listing is removed, and allow a
-- purchased stack to split one copy onto a listing.
--
-- 1. collection_items.listing_id is ON DELETE SET NULL. The listing-delete
--    trigger ran AFTER DELETE, so the FK had already cleared listing_id and
--    the restore-to-owned update matched no rows. Copies stayed "listed"
--    with a null listing_id and could not be sold from the collection again.
-- 2. Splitting a quantity > 1 row copied transaction_id onto the listed
--    child. uq_collection_items_purchase_tx then aborted the attach, and
--    listing creation rolled the new listing back.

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

    -- Keep the purchase idempotency key on the remaining owned stack.
    INSERT INTO public.collection_items (
      user_id, card_key, variant, condition, is_graded, grading_company,
      grade_note, quantity, purchase_price, purchase_date, custom_value, note,
      source, status, listing_id, transaction_id, unidentified_label
    ) VALUES (
      v_item.user_id, v_item.card_key, v_item.variant, v_item.condition,
      v_item.is_graded, v_item.grading_company, v_item.grade_note, 1,
      v_item.purchase_price, v_item.purchase_date, v_item.custom_value,
      v_item.note, v_item.source, 'listed', p_listing_id, NULL,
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

-- BEFORE DELETE so listing_id is still present when the copy is restored.
DROP TRIGGER IF EXISTS collection_sync_listing_delete ON public.listings;
CREATE TRIGGER collection_sync_listing_delete
  BEFORE DELETE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.collection_sync_listing_status();

REVOKE ALL ON FUNCTION public.collection_attach_listing(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collection_attach_listing(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.collection_attach_listing(UUID, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.collection_sync_listing_status() FROM PUBLIC, anon, authenticated;
