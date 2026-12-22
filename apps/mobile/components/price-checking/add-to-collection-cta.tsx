import { useState } from "react";
import { View } from "react-native";
import { router, type Href } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers } from "lucide-react-native";
import {
  CARD_CONDITIONS,
  CONDITION_LABELS,
  GRADING_COMPANIES,
  collectionItemWriteSchema,
  queryKeys,
  type CardCondition,
  type CardmarketVariant,
  type CollectionMutationResponse,
  type CollectionOwnershipResponse,
  type CollectionSource,
} from "@deckdealr/shared";

import { api, ApiError } from "@/lib/api/client";
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/lib/theme-colors";
import { AuthRequired } from "@/components/shared";
import {
  Badge,
  Button,
  Select,
  Skeleton,
  Text,
  toast,
  type SelectOption,
} from "@/components/ui";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const CONDITION_OPTIONS: SelectOption[] = CARD_CONDITIONS.map((condition) => ({
  value: condition,
  label: CONDITION_LABELS[condition],
}));

type Props = {
  cardKey: string;
  variant: CardmarketVariant;
  condition?: string | null;
  isGraded?: boolean;
  gradingCompany?: string | null;
  gradeNote?: number | null;
  source?: CollectionSource;
  returnTo: string;
  prompt?: string;
};

function isCardCondition(
  value: string | null | undefined,
): value is CardCondition {
  return !!value && (CARD_CONDITIONS as readonly string[]).includes(value);
}

function isGradingCompany(
  value: string | null | undefined,
): value is (typeof GRADING_COMPANIES)[number] {
  return !!value && (GRADING_COMPANIES as readonly string[]).includes(value);
}

async function fetchOwnership(
  cardKey: string,
  variant: CardmarketVariant,
): Promise<CollectionOwnershipResponse> {
  return api.get<CollectionOwnershipResponse>("/api/collection/ownership", {
    searchParams: { card_key: cardKey, variant },
  });
}

export function AddToCollectionCta({
  cardKey,
  variant,
  condition,
  isGraded = false,
  gradingCompany,
  gradeNote,
  source = "search",
  returnTo,
  prompt = "Ajoutez cette carte à votre collection pour en suivre la valeur.",
}: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const primary = useThemeColor("primary");
  const primaryForeground = useThemeColor("primaryForeground");
  const [conditionOpen, setConditionOpen] = useState(false);
  const [pickedCondition, setPickedCondition] = useState<CardCondition | null>(
    isCardCondition(condition) ? condition : null,
  );

  const ownershipQuery = useQuery({
    queryKey: queryKeys.collection.ownership(cardKey, variant),
    queryFn: () => fetchOwnership(cardKey, variant),
    enabled: !!user && cardKey.length > 0,
    staleTime: 30_000,
  });

  const addMutation = useMutation({
    mutationFn: async (nextCondition: CardCondition | null) => {
      const graded =
        isGraded && isGradingCompany(gradingCompany) && gradeNote != null;
      const payload = collectionItemWriteSchema.parse({
        card_key: cardKey,
        variant,
        condition: graded ? null : nextCondition,
        is_graded: graded,
        grading_company: graded ? gradingCompany : null,
        grade_note: graded ? gradeNote : null,
        quantity: 1,
        source,
      });
      return api.post<CollectionMutationResponse>("/api/collection", payload);
    },
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: queryKeys.collection.all });
      toast.success(
        result?.merged
          ? "Quantité mise à jour dans votre collection"
          : "Carte ajoutée à votre collection",
      );
      setConditionOpen(false);
    },
    onError: (error) => {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Impossible d’ajouter cette carte";
      toast.error("Ajout impossible", message);
    },
  });

  const owned = ownershipQuery.data?.owned === true;
  const quantity = ownershipQuery.data?.quantity ?? 0;
  const collectionHref =
    `/profile/collection/${encodeURIComponent(cardKey)}?variant=${variant}` as Href;

  const handleAdd = () => {
    const graded =
      isGraded && isGradingCompany(gradingCompany) && gradeNote != null;
    if (graded) {
      addMutation.mutate(null);
      return;
    }
    if (isCardCondition(condition)) {
      addMutation.mutate(condition);
      return;
    }
    setConditionOpen(true);
  };

  if (!user) {
    return (
      <View className="overflow-hidden rounded-2xl border border-border bg-card">
        <AuthRequired
          icon={<Layers size={28} color={primary} />}
          title="Connectez-vous pour gérer votre collection"
          description="Ajoutez vos cartes, suivez leur valeur et préparez vos ventes."
          returnTo={returnTo}
        />
      </View>
    );
  }

  if (ownershipQuery.isLoading) {
    return <Skeleton className="h-24 w-full rounded-2xl" />;
  }

  return (
    <View className="rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-start gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Layers size={18} color={primary} />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-semibold">Ma collection</Text>
          {owned ? (
            <Text variant="muted">
              Vous possédez déjà {quantity} exemplaire
              {quantity > 1 ? "s" : ""} de cette carte.
            </Text>
          ) : (
            <Text variant="muted">{prompt}</Text>
          )}
        </View>
      </View>

      {owned ? (
        <View className="mt-3 flex-row flex-wrap items-center gap-2">
          <Badge variant="success">{`${quantity} dans votre collection`}</Badge>
          <Button
            variant="outline"
            size="sm"
            onPress={() => router.push(collectionHref)}
          >
            Voir dans ma collection
          </Button>
        </View>
      ) : (
        <Button
          className="mt-3"
          onPress={handleAdd}
          loading={addMutation.isPending}
          leftIcon={<Layers size={16} color={primaryForeground} />}
        >
          Ajouter à ma collection
        </Button>
      )}

      <Dialog open={conditionOpen} onOpenChange={setConditionOpen}>
        <DialogHeader>
          <DialogTitle>État de la carte</DialogTitle>
          <DialogDescription>
            Indiquez l’état de l’exemplaire que vous ajoutez à votre collection.
          </DialogDescription>
        </DialogHeader>
        <View className="gap-3 py-2">
          <Select
            title="État de la carte"
            value={pickedCondition}
            onValueChange={(value) => {
              if (isCardCondition(value)) setPickedCondition(value);
            }}
            options={CONDITION_OPTIONS}
            placeholder="Choisir l’état"
          />
        </View>
        <DialogFooter>
          <Button
            variant="outline"
            className="flex-1"
            onPress={() => setConditionOpen(false)}
          >
            Annuler
          </Button>
          <Button
            className="flex-1"
            disabled={!pickedCondition}
            loading={addMutation.isPending}
            onPress={() => {
              if (!pickedCondition) return;
              addMutation.mutate(pickedCondition);
            }}
          >
            Ajouter
          </Button>
        </DialogFooter>
      </Dialog>
    </View>
  );
}
