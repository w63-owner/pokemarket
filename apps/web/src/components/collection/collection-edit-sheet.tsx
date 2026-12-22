"use client";

import { useState } from "react";
import {
  CARD_CONDITIONS,
  COLLECTION_NOTE_MAX_LENGTH,
  CONDITION_LABELS,
  GRADING_COMPANIES,
  type CardCondition,
  type CollectionItemDto,
  type GradingCompany,
} from "@deckdealr/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { usePatchCollectionItem } from "@/hooks/use-collection";
import { toast } from "sonner";

export function CollectionEditSheet({
  item,
  open,
  onOpenChange,
}: {
  item: CollectionItemDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto rounded-t-2xl"
      >
        <SheetHeader>
          <SheetTitle>Modifier l’exemplaire</SheetTitle>
          <SheetDescription>
            Ajustez l’état, la quantité ou la valeur personnalisée. Une quantité
            à 0 retire l’exemplaire.
          </SheetDescription>
        </SheetHeader>
        {item ? (
          <CollectionEditForm
            key={item.id}
            item={item}
            onOpenChange={onOpenChange}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function CollectionEditForm({
  item,
  onOpenChange,
}: {
  item: CollectionItemDto;
  onOpenChange: (open: boolean) => void;
}) {
  const patchItem = usePatchCollectionItem();
  const [condition, setCondition] = useState<CardCondition>(
    item.condition ?? "NEAR_MINT",
  );
  const [isGraded, setIsGraded] = useState(item.is_graded);
  const [gradingCompany, setGradingCompany] = useState<GradingCompany>(
    (item.grading_company as GradingCompany) ?? "PSA",
  );
  const [gradeNote, setGradeNote] = useState(
    item.grade_note != null ? String(item.grade_note) : "10",
  );
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [purchasePrice, setPurchasePrice] = useState(
    item.purchase_price != null ? String(item.purchase_price) : "",
  );
  const [purchaseDate, setPurchaseDate] = useState(item.purchase_date ?? "");
  const [customValue, setCustomValue] = useState(
    item.custom_value != null ? String(item.custom_value) : "",
  );
  const [note, setNote] = useState(item.note ?? "");
  const [variant, setVariant] = useState<"normal" | "holo">(item.variant);

  async function handleSave() {
    const parsedQuantity = Number.parseInt(quantity, 10);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      toast.error("Indiquez une quantité valide.");
      return;
    }

    try {
      const result = await patchItem.mutateAsync({
        id: item.id,
        patch: {
          variant,
          condition: isGraded ? null : condition,
          is_graded: isGraded,
          grading_company: isGraded ? gradingCompany : null,
          grade_note: isGraded ? Number.parseFloat(gradeNote) : null,
          quantity: parsedQuantity,
          purchase_price: purchasePrice === "" ? null : Number(purchasePrice),
          purchase_date: purchaseDate || null,
          custom_value: customValue === "" ? null : Number(customValue),
          note: note.trim() || null,
        },
      });
      if (!result.deleted) {
        toast.success("Exemplaire mis à jour.");
      }
      onOpenChange(false);
    } catch {
      // Toast handled by the mutation.
    }
  }

  return (
    <>
      <div className="space-y-3 px-4">
        <div className="space-y-1">
          <Label>Variante</Label>
          <Select
            value={variant}
            onValueChange={(value) => {
              if (value === "normal" || value === "holo") setVariant(value);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {(value: string | null) =>
                  value === "holo" ? "Holo" : "Normale"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">Normale</SelectItem>
              <SelectItem value="holo">Holo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between rounded-xl border px-3 py-2">
          <Label htmlFor="graded-switch">Carte gradée</Label>
          <Switch
            id="graded-switch"
            checked={isGraded}
            onCheckedChange={(checked) => setIsGraded(checked === true)}
          />
        </div>

        {isGraded ? (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Société</Label>
              <Select
                value={gradingCompany}
                onValueChange={(value) => {
                  if (
                    value &&
                    (GRADING_COMPANIES as readonly string[]).includes(value)
                  ) {
                    setGradingCompany(value as GradingCompany);
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {(value: string | null) => value ?? "Choisir l’organisme"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {GRADING_COMPANIES.map((company) => (
                    <SelectItem key={company} value={company}>
                      {company}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="grade-note">Note</Label>
              <Input
                id="grade-note"
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={gradeNote}
                onChange={(event) => setGradeNote(event.target.value)}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <Label>État</Label>
            <Select
              value={condition}
              onValueChange={(value) => {
                if (
                  value &&
                  (CARD_CONDITIONS as readonly string[]).includes(value)
                ) {
                  setCondition(value as CardCondition);
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(value: string | null) =>
                    value && value in CONDITION_LABELS
                      ? CONDITION_LABELS[value as CardCondition]
                      : "Choisir l’état"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CARD_CONDITIONS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {CONDITION_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="quantity">Quantité</Label>
            <Input
              id="quantity"
              type="number"
              min={0}
              max={99}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="purchase-price">Prix d’achat (€)</Label>
            <Input
              id="purchase-price"
              type="number"
              min={0}
              step="0.01"
              value={purchasePrice}
              onChange={(event) => setPurchasePrice(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="purchase-date">Date d’achat</Label>
          <Input
            id="purchase-date"
            type="date"
            value={purchaseDate}
            onChange={(event) => setPurchaseDate(event.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="custom-value">Valeur personnalisée (€)</Label>
          <Input
            id="custom-value"
            type="number"
            min={0}
            step="0.01"
            value={customValue}
            onChange={(event) => setCustomValue(event.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="note">Note</Label>
          <Textarea
            id="note"
            maxLength={COLLECTION_NOTE_MAX_LENGTH}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>

      <SheetFooter>
        <Button
          type="button"
          className="w-full"
          disabled={patchItem.isPending}
          onClick={() => void handleSave()}
        >
          Enregistrer
        </Button>
      </SheetFooter>
    </>
  );
}
