import { CollectionSkeleton } from "@/components/collection/collection-skeleton";

export default function CollectionLoading() {
  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <CollectionSkeleton />
    </div>
  );
}
