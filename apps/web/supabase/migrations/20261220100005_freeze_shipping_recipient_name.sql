ALTER TABLE public.transactions
  ADD COLUMN shipping_recipient_name TEXT;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_shipping_recipient_name_valid
  CHECK (
    shipping_recipient_name IS NULL
    OR (
      length(btrim(shipping_recipient_name)) BETWEEN 2 AND 120
      AND shipping_recipient_name = btrim(shipping_recipient_name)
    )
  );

COMMENT ON COLUMN public.transactions.shipping_recipient_name IS
  'Immutable recipient name captured when the checkout transaction is created.';

CREATE FUNCTION public.prevent_shipping_recipient_name_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.shipping_recipient_name IS DISTINCT FROM OLD.shipping_recipient_name THEN
    RAISE EXCEPTION 'shipping_recipient_name is immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER transactions_shipping_recipient_name_immutable
  BEFORE UPDATE OF shipping_recipient_name ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_shipping_recipient_name_change();
