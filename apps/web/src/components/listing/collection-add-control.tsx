"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Layers, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  CARD_CONDITIONS,
  CONDITION_LABELS,
  GRADING_COMPANIES,
  queryKeys,
  type CardCondition,
  type CardmarketVariant,
  type CollectionSource,
  type GradingCompany,
} from "@deckdealr/shared";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import {
  addCollectionItem,
  buildCollectionWritePayload,
  CollectionApiError,
  isCardCondition,
  isGradingCompany,
  redirectToLogin,
} from "@/components/listing/collection-api";

type CollectionAddControlProps = {
  cardKey: string;
  variant: CardmarketVariant;
  condition?: string | null;
  isGraded?: boolean;
  gradingCompany?: string | null;
  gradeNote?: number | null;
  source?: CollectionSource;
  loginNext?: string;
  children?: ReactNode;
  className?: string;
  size?: "default" | "lg" | "sm";
  buttonVariant?: "default" | "outline" | "secondary";
  label?: string;
};

export function CollectionAddControl({
  cardKey,
  variant,
  condition,
  isGraded = false,
  gradingCompany,
  gradeNote,
  source = "search",
  loginNext,
  children,
  className,
  size = "default",
  buttonVariant = "outline",
  label = "Ajouter à ma collection",
}: CollectionAddControlProps) {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedCondition, setSelectedCondition] = useState<
    CardCondition | ""
  >(isCardCondition(condition) ? condition : "");
  const [graded, setGraded] = useState(isGraded);
  const [selectedCompany, setSelectedCompany] = useState<GradingCompany | "">(
    isGradingCompany(gradingCompany) ? gradingCompany : "",
  );
  const [selectedGrade, setSelectedGrade] = useState(
    gradeNote != null ? String(gradeNote) : "",
  );

  const canSubmitDirectly =
    (isGraded &&
      isGradingCompany(gradingCompany) &&
      gradeNote != null &&
      gradeNote >= 1 &&
      gradeNote <= 10) ||
    (!isGraded && isCardCondition(condition));

  const mutation = useMutation({
    mutationFn: addCollectionItem,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.collection.all });
      toast.success(
        result.merged
          ? "Quantité mise à jour dans votre collection."
          : "Carte ajoutée à votre collection.",
      );
      setOpen(false);
    },
    onError: (error: Error) => {
      if (error instanceof CollectionApiError && error.status === 401) {
        redirectToLogin(loginNext);
        return;
      }
      toast.error(error.message);
    },
  });

  function submit(payload: {
    condition: CardCondition | null;
    isGraded: boolean;
    gradingCompany: GradingCompany | null;
    gradeNote: number | null;
  }) {
    mutation.mutate(
      buildCollectionWritePayload({
        cardKey,
        variant,
        condition: payload.condition,
        isGraded: payload.isGraded,
        gradingCompany: payload.gradingCompany,
        gradeNote: payload.gradeNote,
        source,
      }),
    );
  }

  function handleClick() {
    if (loading) return;
    if (!user) {
      redirectToLogin(loginNext);
      return;
    }
    if (canSubmitDirectly) {
      submit({
        condition: isCardCondition(condition) ? condition : null,
        isGraded,
        gradingCompany: isGradingCompany(gradingCompany)
          ? gradingCompany
          : null,
        gradeNote: gradeNote ?? null,
      });
      return;
    }
    setOpen(true);
  }

  function handleConfirm() {
    if (graded) {
      const parsedGrade = Number(selectedGrade.replace(",", "."));
      if (!selectedCompany || !Number.isFinite(parsedGrade)) {
        toast.error("Indiquez l’organisme et la note de gradation.");
        return;
      }
      submit({
        condition: null,
        isGraded: true,
        gradingCompany: selectedCompany,
        gradeNote: parsedGrade,
      });
      return;
    }

    if (!selectedCondition) {
      toast.error("Choisissez l’état de la carte.");
      return;
    }

    submit({
      condition: selectedCondition,
      isGraded: false,
      gradingCompany: null,
      gradeNote: null,
    });
  }

  return (
    <>
      <Button
        type="button"
        variant={buttonVariant}
        size={size}
        className={className}
        disabled={mutation.isPending || loading}
        onClick={handleClick}
      >
        {mutation.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Layers className="size-4" aria-hidden="true" />
        )}
        {children ?? label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter à ma collection</DialogTitle>
            <DialogDescription>
              Indiquez l’état de votre exemplaire pour estimer sa valeur.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="collection-add-graded">Carte gradée</Label>
                <p className="text-muted-foreground mt-1 text-xs">
                  Gradée par un organisme officiel
                </p>
              </div>
              <Switch
                id="collection-add-graded"
                checked={graded}
                onCheckedChange={setGraded}
              />
            </div>

            {graded ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Organisme</Label>
                  <Select
                    value={selectedCompany}
                    onValueChange={(value) =>
                      setSelectedCompany(value as GradingCompany)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choisir l’organisme">
                        {(value: string | null) =>
                          value ?? "Choisir l’organisme"
                        }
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
                <div className="space-y-1.5">
                  <Label htmlFor="collection-add-grade">Note (1–10)</Label>
                  <Input
                    id="collection-add-grade"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max="10"
                    step="0.5"
                    value={selectedGrade}
                    onChange={(event) => setSelectedGrade(event.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>État de la carte</Label>
                <Select
                  value={selectedCondition}
                  onValueChange={(value) =>
                    setSelectedCondition(value as CardCondition)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choisir l’état">
                      {(value: string | null) =>
                        value && value in CONDITION_LABELS
                          ? CONDITION_LABELS[value as CardCondition]
                          : "Choisir l’état"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CARD_CONDITIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {CONDITION_LABELS[item]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button
              type="button"
              disabled={mutation.isPending}
              onClick={handleConfirm}
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
