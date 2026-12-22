import { Skeleton } from "@/components/ui/skeleton";

export default function CollectionCardLoading() {
  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 py-6">
      <Skeleton className="mx-auto aspect-[5/7] w-40 rounded-xl" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="h-24 rounded-xl" />
    </div>
  );
}
