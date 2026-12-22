"use client";

import { CollectionDetailScreen } from "@/components/collection/collection-detail-screen";

export function CollectionDetailClient({
  cardKey,
  variantParam,
}: {
  cardKey: string;
  variantParam: string | null;
}) {
  return (
    <CollectionDetailScreen cardKey={cardKey} variantParam={variantParam} />
  );
}
