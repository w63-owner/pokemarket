-- Tighten Data API grants created by default privileges on the first collection migration.

REVOKE ALL ON TABLE public.collection_preferences FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.collection_items FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.collection_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_preferences TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_items TO service_role;

REVOKE ALL ON FUNCTION public.collection_attach_listing(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collection_attach_listing(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.collection_attach_listing(UUID, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.collection_sync_listing_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.collection_sync_transaction_status() FROM PUBLIC, anon, authenticated;
