-- Once a listing is reserved, locked for checkout, or sold, the row is the
-- record of what the buyer agreed to buy. Order history prefers the live
-- listing title and cover over transactions.listing_title, so a seller
-- update rewrites that record after payment.
--
-- auth.uid() is null for the service role (checkout, webhooks, cron). Those
-- writers may still change status. Authenticated sellers keep edit rights
-- only while the listing is DRAFT or ACTIVE.

CREATE OR REPLACE FUNCTION public.guard_committed_listing_content()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id UUID;
  caller_is_admin BOOLEAN := FALSE;
BEGIN
  IF OLD.status IS NULL OR OLD.status NOT IN ('LOCKED', 'RESERVED', 'SOLD') THEN
    RETURN NEW;
  END IF;

  caller_id := auth.uid();

  IF caller_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT (role = 'admin') INTO caller_is_admin
  FROM public.profiles
  WHERE id = caller_id;

  IF caller_is_admin IS TRUE THEN
    RETURN NEW;
  END IF;

  IF NEW.title IS DISTINCT FROM OLD.title
    OR NEW.description IS DISTINCT FROM OLD.description
    OR NEW.price_seller IS DISTINCT FROM OLD.price_seller
    OR NEW.condition IS DISTINCT FROM OLD.condition
    OR NEW.is_graded IS DISTINCT FROM OLD.is_graded
    OR NEW.grading_company IS DISTINCT FROM OLD.grading_company
    OR NEW.grade_note IS DISTINCT FROM OLD.grade_note
    OR NEW.cover_image_url IS DISTINCT FROM OLD.cover_image_url
    OR NEW.back_image_url IS DISTINCT FROM OLD.back_image_url
    OR NEW.card_ref_id IS DISTINCT FROM OLD.card_ref_id
    OR NEW.card_variant IS DISTINCT FROM OLD.card_variant
    OR NEW.card_series IS DISTINCT FROM OLD.card_series
    OR NEW.card_block IS DISTINCT FROM OLD.card_block
    OR NEW.card_number IS DISTINCT FROM OLD.card_number
    OR NEW.card_language IS DISTINCT FROM OLD.card_language
    OR NEW.card_rarity IS DISTINCT FROM OLD.card_rarity
    OR NEW.card_illustrator IS DISTINCT FROM OLD.card_illustrator
    OR NEW.delivery_weight_class IS DISTINCT FROM OLD.delivery_weight_class
  THEN
    RAISE EXCEPTION
      'LISTING_LOCKED: cannot change the item on a % listing', OLD.status
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_committed_listing_content() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guard_committed_listing_content()
  TO authenticated, service_role;

DROP TRIGGER IF EXISTS listings_guard_committed_content ON public.listings;

CREATE TRIGGER listings_guard_committed_content
  BEFORE UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_committed_listing_content();
