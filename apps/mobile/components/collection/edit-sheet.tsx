import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import {
  CARD_CONDITIONS,
  COLLECTION_NOTE_MAX_LENGTH,
  CONDITION_LABELS,
  GRADING_COMPANIES,
  type CardCondition,
  type CollectionItemDto,
  type CollectionItemPatch,
  type GradingCompany,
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
  Textarea,
} from "@/components/ui";
import { rememberSessionCondition } from "@/hooks/use-collection";
import { QuantityStepper } from "./quantity-stepper";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: CollectionItemDto | null;
  saving?: boolean;
  onSave: (patch: CollectionItemPatch) => void;
  onRemove: () => void;
};

function parseMoney(raw: string): number | null {
  const trimmed = raw.trim().replace(",", ".");
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function CollectionEditSheet({
  open,
  onOpenChange,
  item,
  saving,
  onSave,
  onRemove,
}: Props) {
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState<CardCondition>("NEAR_MINT");
  const [isGraded, setIsGraded] = useState(false);
  const [company, setCompany] = useState<GradingCompany>("PSA");
  const [gradeNote, setGradeNote] = useState("10");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!item) return;
    setQuantity(item.quantity);
    setCondition(item.condition ?? "NEAR_MINT");
    setIsGraded(item.is_graded);
    setCompany((item.grading_company as GradingCompany) ?? "PSA");
    setGradeNote(item.grade_note != null ? String(item.grade_note) : "10");
    setPurchasePrice(
      item.purchase_price != null ? String(item.purchase_price) : "",
    );
    setPurchaseDate(item.purchase_date ?? "");
    setCustomValue(item.custom_value != null ? String(item.custom_value) : "");
    setNote(item.note ?? "");
  }, [item]);

  if (!item) return null;

  const handleSave = () => {
    if (quantity === 0) {
      onRemove();
      return;
    }
    if (!isGraded) rememberSessionCondition(condition);
    const patch: CollectionItemPatch = {
      quantity,
      condition: isGraded ? null : condition,
      is_graded: isGraded,
      grading_company: isGraded ? company : null,
      grade_note: isGraded ? Number(gradeNote) : null,
      purchase_price: parseMoney(purchasePrice),
      purchase_date: purchaseDate.trim() || null,
      custom_value: parseMoney(customValue),
      note: note.trim() || null,
    };
    onSave(patch);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={["90%"]}
      footer={
        <View className="border-t border-border bg-card px-4 py-3">
          <Button onPress={handleSave} loading={saving}>
            Enregistrer
          </Button>
        </View>
      }
    >
      <SheetScrollView contentContainerStyle={{ paddingBottom: 96 }}>
        <Text variant="h4">Modifier l’exemplaire</Text>
        <View className="mt-4 gap-4">
          <View className="gap-2">
            <Label>Quantité</Label>
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              min={0}
              cardName={item.card?.name ?? "cette carte"}
            />
          </View>

          {!isGraded ? (
            <View className="gap-2">
              <Label>État</Label>
              <View className="flex-row flex-wrap gap-2">
                {CARD_CONDITIONS.map((value) => (
                  <Pressable
                    key={value}
                    onPress={() => setCondition(value)}
                    className={
                      condition === value
                        ? "rounded-full bg-primary px-3 py-2"
                        : "rounded-full border border-border px-3 py-2"
                    }
                  >
                    <Text
                      className={
                        condition === value
                          ? "text-xs font-medium text-primary-foreground"
                          : "text-xs font-medium"
                      }
                    >
                      {CONDITION_LABELS[value]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View className="flex-row items-center justify-between">
            <Label>Carte gradée</Label>
            <Switch
              checked={isGraded}
              onCheckedChange={setIsGraded}
              accessibilityLabel="Carte gradée"
            />
          </View>

          {isGraded ? (
            <View className="gap-3">
              <Select
                value={company}
                onValueChange={(value) => setCompany(value as GradingCompany)}
                options={GRADING_COMPANIES.map((c) => ({
                  value: c,
                  label: c,
                }))}
                title="Organisme"
                accessibilityLabel="Organisme de gradation"
              />
              <View className="gap-1">
                <Label>Note</Label>
                <Input
                  value={gradeNote}
                  onChangeText={setGradeNote}
                  keyboardType="decimal-pad"
                  accessibilityLabel="Note de gradation"
                />
              </View>
            </View>
          ) : null}

          <View className="gap-1">
            <Label>Prix d’achat</Label>
            <Input
              value={purchasePrice}
              onChangeText={setPurchasePrice}
              keyboardType="decimal-pad"
              placeholder="Facultatif, en €"
              accessibilityLabel="Prix d’achat"
            />
          </View>
          <View className="gap-1">
            <Label>Date d’achat</Label>
            <Input
              value={purchaseDate}
              onChangeText={setPurchaseDate}
              placeholder="AAAA-MM-JJ"
              autoCapitalize="none"
              accessibilityLabel="Date d’achat"
            />
          </View>
          <View className="gap-1">
            <Label>Ma valeur</Label>
            <Input
              value={customValue}
              onChangeText={setCustomValue}
              keyboardType="decimal-pad"
              placeholder="Remplace la cote, facultatif"
              accessibilityLabel="Ma valeur"
            />
          </View>
          <View className="gap-1">
            <Label>Note</Label>
            <Textarea
              value={note}
              onChangeText={(text) =>
                setNote(text.slice(0, COLLECTION_NOTE_MAX_LENGTH))
              }
              placeholder="Facultatif, 280 caractères"
              accessibilityLabel="Note"
            />
          </View>

          <Pressable
            onPress={onRemove}
            className="items-center py-3"
            accessibilityRole="button"
            accessibilityLabel="Retirer de la collection"
          >
            <Text className="font-semibold text-destructive">
              Retirer de la collection
            </Text>
          </Pressable>
        </View>
      </SheetScrollView>
    </Sheet>
  );
}
