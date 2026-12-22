-- Restore sale observation capture to the real listings columns.
-- The rebrand migration selected l.card_key / l.card_condition / l.language / l.variant,
-- which do not exist on public.listings and abort COMPLETED transitions.

CREATE OR REPLACE FUNCTION private.capture_deckdealr_sale_observation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_listing public.listings%ROWTYPE;
  v_card_price NUMERIC(10, 2);
BEGIN
  IF NEW.status = 'COMPLETED'
     AND OLD.status IS DISTINCT FROM 'COMPLETED' THEN
    SELECT *
    INTO v_listing
    FROM public.listings
    WHERE id = NEW.listing_id;

    v_card_price := round(
      NEW.total_amount - COALESCE(NEW.shipping_cost, 0),
      2
    );

    IF v_listing.card_ref_id IS NOT NULL AND v_card_price > 0 THEN
      INSERT INTO private.deckdealr_sale_observations (
        transaction_id,
        card_key,
        card_price,
        condition,
        language,
        is_graded,
        grading_company,
        grade_note,
        variant,
        sold_at,
        excluded_from_aggregates,
        refunded_at
      )
      VALUES (
        NEW.id,
        v_listing.card_ref_id,
        v_card_price,
        v_listing.condition,
        lower(COALESCE(v_listing.card_language, 'fr')),
        COALESCE(v_listing.is_graded, FALSE),
        v_listing.grading_company,
        v_listing.grade_note,
        v_listing.card_variant,
        COALESCE(NEW.updated_at, now()),
        COALESCE(NEW.refunded_amount_minor, 0) > 0,
        CASE
          WHEN COALESCE(NEW.refunded_amount_minor, 0) > 0
            THEN COALESCE(NEW.refunded_at, now())
          ELSE NULL
        END
      )
      ON CONFLICT (transaction_id) DO NOTHING;
    END IF;
  END IF;

  IF (
    NEW.status = 'REFUNDED'
    OR COALESCE(NEW.refunded_amount_minor, 0) > 0
  ) THEN
    UPDATE private.deckdealr_sale_observations
    SET excluded_from_aggregates = TRUE,
        refunded_at = COALESCE(NEW.refunded_at, refunded_at, now())
    WHERE transaction_id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.capture_deckdealr_sale_observation()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS capture_deckdealr_sale_observation
  ON public.transactions;

CREATE TRIGGER capture_deckdealr_sale_observation
  AFTER UPDATE OF status, refunded_amount_minor ON public.transactions
  FOR EACH ROW
  WHEN (
    OLD.status IS DISTINCT FROM NEW.status
    OR OLD.refunded_amount_minor IS DISTINCT FROM NEW.refunded_amount_minor
  )
  EXECUTE FUNCTION private.capture_deckdealr_sale_observation();
