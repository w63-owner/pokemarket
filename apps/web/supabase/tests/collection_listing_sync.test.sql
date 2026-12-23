BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(6);

INSERT INTO auth.users (id, email, aud, role, raw_user_meta_data)
VALUES
  (
    '71000000-0000-4000-8000-000000000001',
    'collection-seller@example.test',
    'authenticated',
    'authenticated',
    '{"username":"collection_seller"}'::jsonb
  ),
  (
    '71000000-0000-4000-8000-000000000002',
    'collection-buyer@example.test',
    'authenticated',
    'authenticated',
    '{"username":"collection_buyer"}'::jsonb
  );

INSERT INTO public.tcgdex_cards (language, id, name)
VALUES ('fr', 'collection-sync-1', 'Carte collection');

INSERT INTO public.listings (
  id, seller_id, title, price_seller, status, card_ref_id, condition, is_graded
)
VALUES (
  '72000000-0000-4000-8000-000000000001',
  '71000000-0000-4000-8000-000000000001',
  'Carte collection listée',
  25,
  'ACTIVE',
  'fr-collection-sync-1',
  'NEAR_MINT',
  FALSE
);

INSERT INTO public.collection_items (
  id, user_id, card_key, variant, condition, quantity, source, status, listing_id
)
VALUES (
  '73000000-0000-4000-8000-000000000001',
  '71000000-0000-4000-8000-000000000001',
  'fr-collection-sync-1',
  'normal',
  'NEAR_MINT',
  1,
  'search',
  'listed',
  '72000000-0000-4000-8000-000000000001'
);

DELETE FROM public.listings
WHERE id = '72000000-0000-4000-8000-000000000001';

SELECT is(
  (
    SELECT status
    FROM public.collection_items
    WHERE id = '73000000-0000-4000-8000-000000000001'
  ),
  'owned',
  'deleting a listing returns the collection copy to owned'
);

SELECT is(
  (
    SELECT listing_id
    FROM public.collection_items
    WHERE id = '73000000-0000-4000-8000-000000000001'
  ),
  NULL,
  'deleting a listing clears the collection listing_id'
);

INSERT INTO public.listings (
  id, seller_id, title, price_seller, status, card_ref_id, condition, is_graded
)
VALUES
  (
    '72000000-0000-4000-8000-000000000002',
    '71000000-0000-4000-8000-000000000001',
    'Carte collection achetée',
    30,
    'SOLD',
    'fr-collection-sync-1',
    'NEAR_MINT',
    FALSE
  ),
  (
    '72000000-0000-4000-8000-000000000003',
    '71000000-0000-4000-8000-000000000001',
    'Carte collection à revendre',
    35,
    'ACTIVE',
    'fr-collection-sync-1',
    'NEAR_MINT',
    FALSE
  );

INSERT INTO public.transactions (
  id, listing_id, buyer_id, seller_id, total_amount, fee_amount, shipping_cost, status
)
VALUES (
  '74000000-0000-4000-8000-000000000001',
  '72000000-0000-4000-8000-000000000002',
  '71000000-0000-4000-8000-000000000002',
  '71000000-0000-4000-8000-000000000001',
  37,
  2,
  5,
  'COMPLETED'
);

INSERT INTO public.collection_items (
  id, user_id, card_key, variant, condition, quantity, source, status, transaction_id
)
VALUES (
  '73000000-0000-4000-8000-000000000002',
  '71000000-0000-4000-8000-000000000001',
  'fr-collection-sync-1',
  'normal',
  'NEAR_MINT',
  2,
  'purchase',
  'owned',
  '74000000-0000-4000-8000-000000000001'
);

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"71000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

SELECT lives_ok(
  $$
    SELECT public.collection_attach_listing(
      '73000000-0000-4000-8000-000000000002',
      '72000000-0000-4000-8000-000000000003'
    )
  $$,
  'a purchased stack can list one copy without colliding on transaction_id'
);

SELECT is(
  (
    SELECT quantity
    FROM public.collection_items
    WHERE id = '73000000-0000-4000-8000-000000000002'
  ),
  1,
  'the remaining purchased stack keeps quantity 1'
);

SELECT is(
  (
    SELECT transaction_id
    FROM public.collection_items
    WHERE id = '73000000-0000-4000-8000-000000000002'
  ),
  '74000000-0000-4000-8000-000000000001'::uuid,
  'the remaining purchased stack keeps the purchase transaction_id'
);

SELECT is(
  (
    SELECT transaction_id
    FROM public.collection_items
    WHERE listing_id = '72000000-0000-4000-8000-000000000003'
      AND status = 'listed'
  ),
  NULL,
  'the listed split copy does not reuse the purchase transaction_id'
);

SELECT * FROM finish();
ROLLBACK;
