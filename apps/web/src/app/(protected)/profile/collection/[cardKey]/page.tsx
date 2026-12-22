import { CollectionDetailClient } from "./collection-detail-client";

export default async function CollectionCardPage({
  params,
  searchParams,
}: {
  params: Promise<{ cardKey: string }>;
  searchParams: Promise<{ variant?: string }>;
}) {
  const { cardKey } = await params;
  const { variant } = await searchParams;

  return (
    <CollectionDetailClient
      cardKey={decodeURIComponent(cardKey)}
      variantParam={variant ?? null}
    />
  );
}
