import { useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { MotiView, AnimatePresence } from "moti";
import { Bookmark } from "lucide-react-native";
import {
  CARD_CONDITIONS,
  CONDITION_LABELS,
  RARITY_OPTIONS,
  type FeedFilters,
} from "@deckdealr/shared";

import {
  Button,
  Input,
  Label,
  Select,
  Sheet,
  SheetScrollView,
  Switch,
  Text,
} from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useThemeColor } from "@/lib/theme-colors";
import { duration } from "@/lib/motion";
import { SaveSearchDialog } from "./save-search-dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: FeedFilters;
  onChange: (patch: Partial<FeedFilters>) => void;
  onReset: () => void;
  activeCount: number;
};

const RARITY_SELECT_OPTIONS = [
  { value: "", label: "Toutes" },
  ...RARITY_OPTIONS.map((r) => ({ value: r.value, label: r.label })),
];

const CONDITION_SELECT_OPTIONS = [
  { value: "", label: "Tous" },
  ...CARD_CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] })),
];

function parseNumberInput(raw: string): number | undefined {
  if (!raw) return undefined;
  const normalized = raw.replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : undefined;
}

export function AdvancedFiltersSheet({
  open,
  onOpenChange,
  filters,
  onChange,
  onReset,
  activeCount,
}: Props) {
  const { isAuthenticated } = useAuth();
  const primary = useThemeColor("primary");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [openSaveAfterDismiss, setOpenSaveAfterDismiss] = useState(false);
  const gradeMaxRef = useRef<TextInput>(null);
  const priceMinRef = useRef<TextInput>(null);
  const priceMaxRef = useRef<TextInput>(null);

  const handleSaveSearchPress = () => {
    setOpenSaveAfterDismiss(true);
    onOpenChange(false);
  };

  const handleDismissComplete = () => {
    if (!openSaveAfterDismiss) return;
    setOpenSaveAfterDismiss(false);
    setSaveDialogOpen(true);
  };

  const footerEl = (
    <>
      {isAuthenticated && activeCount > 0 ? (
        <Pressable
          onPress={handleSaveSearchPress}
          accessibilityRole="button"
          accessibilityLabel="Sauvegarder cette recherche"
          className="mb-3 flex-row items-center justify-center gap-1.5 self-center px-3 py-1.5"
        >
          <Bookmark size={14} color={primary} />
          <Text className="text-sm font-medium text-primary">
            Sauvegarder cette recherche
          </Text>
        </Pressable>
      ) : null}
      <View className="flex-row gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onPress={() => {
            onReset();
          }}
        >
          Réinitialiser
        </Button>
        <Button className="flex-1" onPress={() => onOpenChange(false)}>
          Voir les résultats
        </Button>
      </View>
    </>
  );

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        onDismissComplete={handleDismissComplete}
        snapPoints={["92%"]}
        footer={footerEl}
      >
        <View className="flex-row items-center justify-between pb-2">
          <Text variant="h3">Filtres avancés</Text>
          {activeCount > 0 ? (
            <View className="rounded-full bg-secondary px-2.5 py-0.5">
              <Text className="text-xs font-medium">{activeCount}</Text>
            </View>
          ) : null}
        </View>

        {/* paddingBottom offsets the sticky footer so the last row isn't
          hidden behind it (footer ≈ button 44 + paddingTop 8 + paddingBottom 24 = 76dp). */}
        <SheetScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 76 }}
        >
          <View className="gap-1.5">
            <Label id="filters-block-label">Bloc</Label>
            <Input
              inputId="filters-block"
              labelledBy="filters-block-label"
              label="Bloc"
              placeholder="Ex: Écarlate et Violet…"
              value={filters.series ?? ""}
              onChangeText={(v) => onChange({ series: v || undefined })}
            />
          </View>

          <View className="mt-3 gap-1.5">
            <Label id="filters-set-label">Série / Extension</Label>
            <Input
              inputId="filters-set"
              labelledBy="filters-set-label"
              label="Série ou extension"
              placeholder="Ex: Flammes Obsidiennes…"
              value={filters.set ?? ""}
              onChangeText={(v) => onChange({ set: v || undefined })}
            />
          </View>

          <View className="mt-3 gap-1.5">
            <Label id="filters-card-number-label">N° de carte</Label>
            <Input
              inputId="filters-card-number"
              labelledBy="filters-card-number-label"
              label="Numéro de carte"
              placeholder="Ex: 25/165"
              value={filters.card_number ?? ""}
              onChangeText={(v) => onChange({ card_number: v || undefined })}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View className="mt-3 gap-1.5">
            <Label id="filters-rarity-label">Rareté</Label>
            <Select
              selectId="filters-rarity"
              labelledBy="filters-rarity-label"
              accessibilityLabel="Rareté"
              value={filters.rarity ?? ""}
              onValueChange={(val) => onChange({ rarity: val || undefined })}
              options={RARITY_SELECT_OPTIONS}
              placeholder="Toutes"
              title="Rareté"
            />
          </View>

          <View className="mt-3 gap-1.5">
            <Label id="filters-condition-label">État</Label>
            <Select
              selectId="filters-condition"
              labelledBy="filters-condition-label"
              accessibilityLabel="État de la carte"
              value={filters.condition ?? ""}
              onValueChange={(val) => onChange({ condition: val || undefined })}
              options={CONDITION_SELECT_OPTIONS}
              placeholder="Tous"
              title="État"
            />
          </View>

          <View className="mt-3 gap-3">
            <View className="flex-row items-center justify-between">
              <Label id="filters-graded-label">Carte gradée</Label>
              <Switch
                accessibilityLabel="Afficher uniquement les cartes gradées"
                accessibilityHint="Affiche les filtres de note lorsque ce réglage est activé."
                checked={!!filters.is_graded}
                onCheckedChange={(checked) =>
                  onChange({
                    is_graded: checked || undefined,
                    ...(!checked && {
                      grade_min: undefined,
                      grade_max: undefined,
                    }),
                  })
                }
              />
            </View>

            <AnimatePresence>
              {filters.is_graded ? (
                <MotiView
                  from={{ opacity: 0, translateY: -4 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  exit={{ opacity: 0, translateY: -4 }}
                  transition={{ type: "timing", duration: duration.fast }}
                >
                  <View className="flex-row gap-2">
                    <View className="flex-1 gap-1">
                      <Label id="filters-grade-min-label">Note minimale</Label>
                      <Input
                        inputId="filters-grade-min"
                        labelledBy="filters-grade-min-label"
                        label="Note minimale"
                        keyboardType="decimal-pad"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => gradeMaxRef.current?.focus()}
                        placeholder="1"
                        value={
                          filters.grade_min !== undefined
                            ? String(filters.grade_min)
                            : ""
                        }
                        onChangeText={(v) =>
                          onChange({ grade_min: parseNumberInput(v) })
                        }
                      />
                    </View>
                    <View className="flex-1 gap-1">
                      <Label id="filters-grade-max-label">Note maximale</Label>
                      <Input
                        ref={gradeMaxRef}
                        inputId="filters-grade-max"
                        labelledBy="filters-grade-max-label"
                        label="Note maximale"
                        keyboardType="decimal-pad"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => priceMinRef.current?.focus()}
                        placeholder="10"
                        value={
                          filters.grade_max !== undefined
                            ? String(filters.grade_max)
                            : ""
                        }
                        onChangeText={(v) =>
                          onChange({ grade_max: parseNumberInput(v) })
                        }
                      />
                    </View>
                  </View>
                </MotiView>
              ) : null}
            </AnimatePresence>
          </View>

          <View className="mt-3 gap-1.5">
            <Label id="filters-price-label">Prix (€)</Label>
            <View className="flex-row items-center gap-2">
              <View className="flex-1 gap-1">
                <Label id="filters-price-min-label" className="sr-only">
                  Prix minimum
                </Label>
                <Input
                  ref={priceMinRef}
                  inputId="filters-price-min"
                  labelledBy="filters-price-min-label"
                  label="Prix minimum"
                  keyboardType="decimal-pad"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => priceMaxRef.current?.focus()}
                  placeholder="Min"
                  value={
                    filters.price_min !== undefined
                      ? String(filters.price_min)
                      : ""
                  }
                  onChangeText={(v) =>
                    onChange({ price_min: parseNumberInput(v) })
                  }
                />
              </View>
              <Text variant="muted">–</Text>
              <View className="flex-1 gap-1">
                <Label id="filters-price-max-label" className="sr-only">
                  Prix maximum
                </Label>
                <Input
                  ref={priceMaxRef}
                  inputId="filters-price-max"
                  labelledBy="filters-price-max-label"
                  label="Prix maximum"
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  placeholder="Max"
                  value={
                    filters.price_max !== undefined
                      ? String(filters.price_max)
                      : ""
                  }
                  onChangeText={(v) =>
                    onChange({ price_max: parseNumberInput(v) })
                  }
                />
              </View>
            </View>
          </View>
        </SheetScrollView>
      </Sheet>

      <SaveSearchDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        filters={filters}
      />
    </>
  );
}
