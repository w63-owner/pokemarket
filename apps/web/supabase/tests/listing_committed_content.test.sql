BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(5);

INSERT INTO auth.users (id, email, aud, role, raw_user_meta_data)
VALUES (
  '7d000000-0000-4000-8000-000000000001',
  'listing-freeze-seller@example.test',
  'authenticated',
  'authenticated',
  '{"username":"listing_freeze_seller"}'::jsonb
);

INSERT INTO public.listings (id, seller_id, title, price_seller, status)
VALUES (
  '7d000000-0000-4000-8000-000000000010',
  '7d000000-0000-4000-8000-000000000001',
  'Original card',
  20,
  'ACTIVE'
);

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"7d000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

SELECT lives_ok(
  $$
    UPDATE public.listings
    SET title = 'Renamed while active'
    WHERE id = '7d000000-0000-4000-8000-000000000010'
  $$,
  'a seller can still edit an active listing'
);

RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);

UPDATE public.listings
SET status = 'SOLD'
WHERE id = '7d000000-0000-4000-8000-000000000010';

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"7d000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

SELECT throws_ok(
  $$
    UPDATE public.listings
    SET title = 'Different card',
        cover_image_url = 'https://example.test/other.jpg',
        price_seller = 1
    WHERE id = '7d000000-0000-4000-8000-000000000010'
  $$,
  '42501',
  'a seller cannot rewrite a sold listing'
);

RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);

SELECT is(
  (
    SELECT title
    FROM public.listings
    WHERE id = '7d000000-0000-4000-8000-000000000010'
  ),
  'Renamed while active',
  'a rejected sold-listing update leaves the title unchanged'
);

UPDATE public.listings
SET status = 'LOCKED'
WHERE id = '7d000000-0000-4000-8000-000000000010';

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"7d000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

SELECT throws_ok(
  $$
    UPDATE public.listings
    SET price_seller = 500
    WHERE id = '7d000000-0000-4000-8000-000000000010'
  $$,
  '42501',
  'a seller cannot change the price of a checkout-locked listing'
);

RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);

SELECT lives_ok(
  $$
    UPDATE public.listings
    SET title = 'Corrected by backend',
        status = 'SOLD'
    WHERE id = '7d000000-0000-4000-8000-000000000010'
  $$,
  'a uid-null backend update can still correct a committed listing'
);

SELECT is(
  (
    SELECT title
    FROM public.listings
    WHERE id = '7d000000-0000-4000-8000-000000000010'
  ),
  'Corrected by backend',
  'the backend correction is stored'
);

SELECT * FROM finish();
ROLLBACK;
