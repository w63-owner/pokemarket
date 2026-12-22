import { Skeleton } from "@/components/ui/skeleton";

export function CollectionSkeleton() {
  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border p-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-4 w-36" />
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
      <div className="flex gap-2 overflow-hidden">
        <Skeleton className="h-16 w-28 shrink-0 rounded-xl" />
        <Skeleton className="h-16 w-28 shrink-0 rounded-xl" />
        <Skeleton className="h-16 w-28 shrink-0 rounded-xl" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex gap-3">
            <Skeleton className="aspect-[5/7] w-14 shrink-0 rounded-lg" />
            <div className="flex flex-1 flex-col justify-center gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
