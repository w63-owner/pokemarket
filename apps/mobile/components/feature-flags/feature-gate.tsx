import { router } from "expo-router";
import { Power } from "lucide-react-native";
import { View } from "react-native";
import type { FeatureFlag } from "@deckdealr/shared";
import { EmptyState } from "@/components/shared";
import { Skeleton } from "@/components/ui";
import { useFeatureFlag } from "@/hooks/use-feature-flags";
import { useThemeColor } from "@/lib/theme-colors";

type FeatureGateProps = {
  flag: FeatureFlag;
  name: string;
  children: React.ReactNode;
};

export function FeatureGate({ flag, name, children }: FeatureGateProps) {
  const { enabled, isLoading, isError, error, usesFallback, retry } =
    useFeatureFlag(flag);
  const mutedForeground = useThemeColor("mutedForeground");

  if (isLoading) {
    return (
      <View
        accessibilityLabel={`Chargement de ${name}`}
        className="flex-1 gap-5 bg-background px-4 py-6"
      >
        <Skeleton className="h-8 w-44" />
        <View className="gap-3">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </View>
      </View>
    );
  }

  // Availability flags deliberately fail open. A network failure or timeout
  // must not replace a usable Favorites/Sell screen with a blank gate.
  if (enabled) return children;

  const unavailableBecauseOfError = isError && usesFallback;

  return (
    <View className="flex-1 items-center justify-center bg-background">
      <EmptyState
        icon={<Power size={28} color={mutedForeground} />}
        title={
          unavailableBecauseOfError
            ? `Impossible de vérifier ${name.toLowerCase()}`
            : `${name} est temporairement indisponible`
        }
        description={
          unavailableBecauseOfError
            ? (error?.message ?? "Une erreur est survenue.")
            : "Cette fonctionnalité a été mise en pause. Elle sera de nouveau accessible prochainement."
        }
        action={{
          label: unavailableBecauseOfError ? "Réessayer" : "Retour à l’accueil",
          onPress: unavailableBecauseOfError
            ? () => {
                void retry();
              }
            : () => router.replace("/"),
        }}
      />
    </View>
  );
}
