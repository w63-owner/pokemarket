import { View } from "react-native";
import { Skeleton } from "@/components/ui";

export function CollectionSkeleton() {
  return (
    <View className="gap-4 p-4">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <View className="flex-row gap-2">
        <Skeleton className="h-16 flex-1 rounded-2xl" />
        <Skeleton className="h-16 flex-1 rounded-2xl" />
        <Skeleton className="h-16 flex-1 rounded-2xl" />
      </View>
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </View>
  );
}
