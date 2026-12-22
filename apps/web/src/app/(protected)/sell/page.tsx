"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, m } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ScanLine,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { CardMarketDetailResponse } from "@deckdealr/shared";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ImageUploader,
  type UploadedListingImages,
} from "@/components/sell/image-uploader";
import { OcrResults } from "@/components/sell/ocr-results";
import { SellForm, type SellFormValues } from "@/components/sell/sell-form";
import { useCreateListing } from "@/hooks/use-listings";
import { toCardLanguageSelectValue } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { OcrCandidate, OcrParsed, OcrResponse } from "@/types/api";
import {
  fetchCollectionItem,
  isCardCondition,
  isCardVariant,
  isGradingCompany,
  parseCatalogCardKey,
} from "@/components/listing/collection-api";

type SellStep = 0 | 1 | 2;

type OcrState = {
  isLoading: boolean;
  parsed: OcrParsed | null;
  candidates: OcrCandidate[];
  selectedCardKey: string | null;
  selectedCandidate: OcrCandidate | null;
  hasRun: boolean;
};

const STEPS = ["Photos", "Identification", "Détails"] as const;

const INITIAL_IMAGES: UploadedListingImages = {
  coverUrl: null,
  backUrl: null,
  coverStoragePath: null,
  backStoragePath: null,
};

const INITIAL_OCR: OcrState = {
  isLoading: false,
  parsed: null,
  candidates: [],
  selectedCardKey: null,
  selectedCandidate: null,
  hasRun: false,
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function candidateDefaults(
  candidate: OcrCandidate | null,
  parsed: OcrParsed | null,
): Partial<SellFormValues> {
  if (candidate) {
    return {
      title: candidate.name,
      card_series: candidate.set_name ?? undefined,
      card_block: candidate.series_name ?? undefined,
      card_number:
        candidate.local_id && candidate.set_official_count
          ? `${candidate.local_id}/${candidate.set_official_count}`
          : (candidate.local_id ?? undefined),
      card_language: toCardLanguageSelectValue(candidate.language) || undefined,
      card_rarity: candidate.rarity ?? undefined,
      card_illustrator: candidate.illustrator ?? undefined,
    };
  }

  if (parsed?.name) {
    return {
      title: parsed.name,
      card_number: parsed.card_number ?? undefined,
      card_language: toCardLanguageSelectValue(parsed.language) || undefined,
    };
  }

  return {};
}

function catalogDefaults(
  card: CardMarketDetailResponse["card"],
  extras: Partial<SellFormValues>,
): Partial<SellFormValues> {
  return {
    title: card.name,
    card_series: card.set_name ?? undefined,
    card_block: card.series_name ?? undefined,
    card_number:
      card.local_id && card.set_official_count
        ? `${card.local_id}/${card.set_official_count}`
        : (card.local_id ?? undefined),
    card_language: toCardLanguageSelectValue(card.language) || undefined,
    card_rarity: card.rarity ?? undefined,
    card_illustrator: card.illustrator ?? undefined,
    ...extras,
  };
}

function parseUuid(value: string | null): string | null {
  if (!value) return null;
  return UUID_RE.test(value) ? value : null;
}

function SellPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createListing = useCreateListing();
  const allowNavigationRef = useRef(false);
  const prefillStartedRef = useRef(false);

  const collectionItemId = parseUuid(searchParams.get("collection_item_id"));
  const urlCardKey = parseCatalogCardKey(searchParams.get("card_key"));
  const urlVariant = isCardVariant(searchParams.get("variant"))
    ? searchParams.get("variant")
    : null;
  const urlCondition = isCardCondition(searchParams.get("condition"))
    ? searchParams.get("condition")
    : null;

  const [step, setStep] = useState<SellStep>(0);
  const [direction, setDirection] = useState(1);
  const [images, setImages] = useState<UploadedListingImages>(INITIAL_IMAGES);
  const [ocr, setOcr] = useState<OcrState>(INITIAL_OCR);
  const [identificationConfirmed, setIdentificationConfirmed] = useState(false);
  const [formDraft, setFormDraft] = useState<Partial<SellFormValues>>({});
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [catalogCardKey, setCatalogCardKey] = useState<string | null>(
    urlCardKey,
  );
  const [isPrefilling, setIsPrefilling] = useState(
    Boolean(urlCardKey || collectionItemId),
  );
  const [skipIdentification, setSkipIdentification] = useState(false);

  const hasBothImages = Boolean(images.coverUrl && images.backUrl);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowNavigationRef.current) return;
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    if (prefillStartedRef.current) return;
    if (!urlCardKey && !collectionItemId) {
      return;
    }

    prefillStartedRef.current = true;

    async function prefillFromCollection() {
      try {
        const item = collectionItemId
          ? await fetchCollectionItem(collectionItemId).catch(() => null)
          : null;
        const cardKey =
          urlCardKey ?? parseCatalogCardKey(item?.card_key ?? null);

        if (!cardKey) {
          setIsPrefilling(false);
          return;
        }

        const response = await fetch(
          `/api/cards/${encodeURIComponent(cardKey)}`,
        );
        if (!response.ok) {
          throw new Error("Impossible de préremplir cette carte.");
        }

        const data = (await response.json()) as CardMarketDetailResponse;
        const variant = isCardVariant(urlVariant)
          ? urlVariant
          : isCardVariant(item?.variant)
            ? item.variant
            : (data.card.available_variants[0] ?? "normal");
        const condition = isCardCondition(urlCondition)
          ? urlCondition
          : isCardCondition(item?.condition)
            ? item.condition
            : undefined;
        const graded = Boolean(item?.is_graded);

        setCatalogCardKey(cardKey);
        setOcr((previous) => ({
          ...previous,
          selectedCardKey: cardKey,
        }));
        setFormDraft(
          catalogDefaults(data.card, {
            card_variant: variant,
            condition: graded ? undefined : condition,
            is_graded: graded,
            grading_company: isGradingCompany(item?.grading_company)
              ? item.grading_company
              : undefined,
            grade_note: item?.grade_note ?? undefined,
          }),
        );
        setIdentificationConfirmed(true);
        setSkipIdentification(true);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Impossible de préremplir cette carte.",
        );
      } finally {
        setIsPrefilling(false);
      }
    }

    void prefillFromCollection();
  }, [collectionItemId, urlCardKey, urlCondition, urlVariant]);

  const goToStep = useCallback(
    (nextStep: SellStep) => {
      if (nextStep === 1 && !hasBothImages) return;
      if (nextStep === 2 && !identificationConfirmed) return;
      const resolvedStep =
        skipIdentification && nextStep === 1 ? (step === 0 ? 2 : 0) : nextStep;
      setDirection(resolvedStep > step ? 1 : -1);
      setStep(resolvedStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [hasBothImages, identificationConfirmed, skipIdentification, step],
  );

  const handleImagesChange = useCallback(
    (next: UploadedListingImages) => {
      const identityChanged =
        images.coverUrl !== next.coverUrl || images.backUrl !== next.backUrl;

      setImages(next);

      if (identityChanged && ocr.hasRun && !skipIdentification) {
        setOcr(INITIAL_OCR);
        setIdentificationConfirmed(false);
        setFormDraft({});
      }
    },
    [images.backUrl, images.coverUrl, ocr.hasRun, skipIdentification],
  );

  const handleOcrScan = useCallback(async () => {
    if (!images.coverUrl) return;

    setIdentificationConfirmed(false);
    setOcr((previous) => ({
      ...previous,
      isLoading: true,
      hasRun: true,
      candidates: [],
      selectedCardKey: null,
      selectedCandidate: null,
    }));

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 55_000);

      let response: Response;
      try {
        response = await fetch("/api/ocr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image_url: images.coverUrl }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || "Erreur lors du scan");
      }

      const data: OcrResponse = await response.json();
      setOcr((previous) => ({
        ...previous,
        isLoading: false,
        parsed: data.parsed,
        candidates: data.candidates,
      }));

      if (data.candidates.length === 0) {
        setIdentificationConfirmed(true);
        setFormDraft(candidateDefaults(null, data.parsed));
        toast.info(
          data.parsed.name
            ? "Les informations détectées ont été préremplies."
            : "Aucune carte identifiée. Vous pourrez saisir les informations manuellement.",
        );
      }
    } catch (error) {
      const isAbort =
        error instanceof DOMException && error.name === "AbortError";
      toast.error(
        isAbort
          ? "L’analyse a pris trop de temps. Réessayez avec une image plus petite."
          : error instanceof Error
            ? error.message
            : "Erreur lors du scan",
      );
      setOcr((previous) => ({ ...previous, isLoading: false }));
    }
  }, [images.coverUrl]);

  const handleCandidateSelect = useCallback(
    (cardKey: string | null) => {
      const candidate = cardKey
        ? (ocr.candidates.find((item) => item.card_key === cardKey) ?? null)
        : null;

      setOcr((previous) => ({
        ...previous,
        selectedCardKey: cardKey,
        selectedCandidate: candidate,
      }));
      setIdentificationConfirmed(true);
      setFormDraft((previous) => ({
        ...previous,
        ...candidateDefaults(candidate, ocr.parsed),
      }));
    },
    [ocr.candidates, ocr.parsed],
  );

  const handleManualIdentification = useCallback(() => {
    setOcr((previous) => ({
      ...previous,
      selectedCardKey: null,
      selectedCandidate: null,
    }));
    setIdentificationConfirmed(true);
  }, []);

  const handleFormSubmit = useCallback(
    (data: SellFormValues) => {
      if (!images.coverUrl || !images.backUrl) {
        toast.error("Veuillez ajouter les photos recto et verso.");
        goToStep(0);
        return;
      }

      createListing.mutate(
        {
          title: data.title,
          description: data.description || null,
          price_seller: data.price_seller,
          condition: data.is_graded ? null : (data.condition ?? null),
          is_graded: data.is_graded,
          grading_company: data.is_graded
            ? (data.grading_company ?? null)
            : null,
          grade_note: data.is_graded ? (data.grade_note ?? null) : null,
          delivery_weight_class: "S",
          cover_image_url: images.coverUrl,
          back_image_url: images.backUrl,
          card_ref_id:
            ocr.selectedCandidate?.card_key ??
            ocr.selectedCardKey ??
            catalogCardKey ??
            null,
          card_variant: data.card_variant,
          card_series: data.card_series ?? null,
          card_block: data.card_block ?? null,
          card_number: data.card_number ?? null,
          card_language: data.card_language ?? null,
          card_rarity: data.card_rarity ?? null,
          card_illustrator: data.card_illustrator ?? null,
          collection_item_id: collectionItemId,
        },
        {
          onSuccess: (listing) => {
            allowNavigationRef.current = true;
            toast.success("Annonce publiée avec succès !");
            router.replace(`/listing/${listing.id}`);
          },
        },
      );
    },
    [
      catalogCardKey,
      collectionItemId,
      createListing,
      goToStep,
      images,
      ocr.selectedCandidate,
      ocr.selectedCardKey,
      router,
    ],
  );

  const discardDraft = useCallback(async () => {
    setIsDiscarding(true);
    const storagePaths = [
      images.coverStoragePath,
      images.backStoragePath,
    ].filter((path): path is string => Boolean(path));

    if (storagePaths.length > 0) {
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("listing-images")
        .remove(storagePaths);

      if (error) {
        toast.error(
          "Impossible de supprimer les photos du brouillon. Veuillez réessayer.",
        );
        setIsDiscarding(false);
        return;
      }
    }

    setImages(INITIAL_IMAGES);
    setOcr(INITIAL_OCR);
    setFormDraft({});
    setIdentificationConfirmed(false);
    allowNavigationRef.current = true;
    router.replace("/");
  }, [images.backStoragePath, images.coverStoragePath, router]);

  const formDefaultValues = useMemo(
    () => ({
      ...candidateDefaults(ocr.selectedCandidate, ocr.parsed),
      ...formDraft,
    }),
    [formDraft, ocr.parsed, ocr.selectedCandidate],
  );

  const detailsBackStep: SellStep = skipIdentification ? 0 : 1;

  return (
    <div className="bg-background fixed inset-0 z-40 flex min-h-dvh flex-col overflow-hidden">
      <header className="border-border bg-background/95 shrink-0 border-b pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-3">
          <button
            type="button"
            onClick={() => setExitDialogOpen(true)}
            className="hover:bg-muted flex size-11 items-center justify-center rounded-full transition-colors"
            aria-label="Quitter la création de l’annonce"
          >
            <X className="size-5" />
          </button>
          <div className="text-center">
            <h1 className="font-heading text-sm font-semibold">
              Créer une annonce
            </h1>
            <p className="text-muted-foreground text-xs">
              Étape {step + 1} sur {STEPS.length}
            </p>
          </div>
          <div className="size-11" aria-hidden="true" />
        </div>

        <nav
          aria-label="Étapes de création"
          className="mx-auto grid w-full max-w-3xl grid-cols-3 gap-2 px-4 pb-3"
        >
          {STEPS.map((label, index) => {
            const target = index as SellStep;
            const enabled =
              target === 0 ||
              (target === 1 && hasBothImages && !skipIdentification) ||
              (target === 2 && identificationConfirmed);

            return (
              <button
                key={label}
                type="button"
                disabled={!enabled}
                onClick={() => goToStep(target)}
                className="group space-y-1.5 text-left disabled:cursor-not-allowed"
                aria-current={step === target ? "step" : undefined}
              >
                <span
                  className={cn(
                    "block h-1 rounded-full transition-colors",
                    index <= step &&
                      (enabled || (skipIdentification && index === 1))
                      ? "bg-brand"
                      : "bg-muted",
                  )}
                />
                <span
                  className={cn(
                    "block truncate text-[11px] font-medium transition-colors sm:text-xs",
                    step === target
                      ? "text-foreground"
                      : "text-muted-foreground",
                    !enabled &&
                      !(skipIdentification && index === 1) &&
                      "opacity-45",
                  )}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-lg px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))]">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <m.section
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-heading text-xl font-bold">
                      Photographiez votre carte
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {skipIdentification
                        ? "Cette carte est déjà identifiée. Ajoutez un recto et un verso nets, sans reflet."
                        : "Ajoutez un recto et un verso nets, sans reflet."}
                    </p>
                    {isPrefilling && (
                      <p className="text-muted-foreground mt-2 text-xs">
                        Préremplissage de la carte en cours…
                      </p>
                    )}
                  </div>
                  <ImageUploader
                    initialCoverUrl={images.coverUrl}
                    initialBackUrl={images.backUrl}
                    initialCoverStoragePath={images.coverStoragePath}
                    initialBackStoragePath={images.backStoragePath}
                    onImagesChange={handleImagesChange}
                  />
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-heading text-xl font-bold">
                      Identifiez la carte
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      L’IA peut retrouver automatiquement la série, le numéro et
                      la rareté.
                    </p>
                  </div>

                  {!ocr.hasRun && (
                    <div className="space-y-3">
                      <Button
                        type="button"
                        className="w-full gap-2"
                        onClick={handleOcrScan}
                      >
                        <Sparkles className="size-4" />
                        Scanner la carte avec l’IA
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full"
                        onClick={handleManualIdentification}
                      >
                        Saisir les informations manuellement
                      </Button>
                    </div>
                  )}

                  {ocr.hasRun && (
                    <>
                      <OcrResults
                        candidates={ocr.candidates}
                        isLoading={ocr.isLoading}
                        selectedCardKey={ocr.selectedCardKey}
                        manualSelected={
                          identificationConfirmed &&
                          ocr.selectedCardKey === null
                        }
                        onSelect={handleCandidateSelect}
                      />

                      {!ocr.isLoading && ocr.candidates.length === 0 && (
                        <div className="border-border bg-card space-y-4 rounded-xl border p-4">
                          <div className="flex items-start gap-3">
                            <ScanLine className="text-brand mt-0.5 size-5 shrink-0" />
                            <div>
                              <p className="font-medium">
                                {ocr.parsed?.name
                                  ? "Informations partielles détectées"
                                  : "Identification manuelle"}
                              </p>
                              <p className="text-muted-foreground mt-1 text-sm">
                                Vous pourrez vérifier et compléter les champs à
                                l’étape suivante.
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={handleOcrScan}
                          >
                            Relancer l’analyse
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <button
                      type="button"
                      onClick={() => goToStep(detailsBackStep)}
                      className="text-muted-foreground hover:text-foreground mb-4 flex items-center gap-1 text-sm transition-colors"
                    >
                      <ArrowLeft className="size-4" />
                      {skipIdentification
                        ? "Modifier les photos"
                        : "Modifier l’identification"}
                    </button>
                    <h2 className="font-heading text-xl font-bold">
                      Finalisez l’annonce
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Vérifiez les informations, l’état et votre prix vendeur.
                    </p>
                  </div>

                  <SellForm
                    key={ocr.selectedCardKey ?? catalogCardKey ?? "manual"}
                    cardKey={ocr.selectedCardKey ?? catalogCardKey}
                    defaultValues={formDefaultValues}
                    onValuesChange={setFormDraft}
                    onSubmit={handleFormSubmit}
                    isLoading={createListing.isPending}
                  />
                </div>
              )}
            </m.section>
          </AnimatePresence>
        </div>
      </main>

      {step < 2 && (
        <footer className="border-border bg-background/95 shrink-0 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-lg gap-3">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => goToStep((step - 1) as SellStep)}
              >
                <ArrowLeft className="size-4" />
                Retour
              </Button>
            )}
            <Button
              type="button"
              className="flex-1"
              disabled={
                (step === 0 && (!hasBothImages || isPrefilling)) ||
                (step === 1 && !identificationConfirmed) ||
                ocr.isLoading
              }
              onClick={() =>
                goToStep(
                  (step === 0 && skipIdentification ? 2 : step + 1) as SellStep,
                )
              }
            >
              Continuer
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </footer>
      )}

      <Dialog open={exitDialogOpen} onOpenChange={setExitDialogOpen}>
        <DialogContent showCloseButton={!isDiscarding}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="text-destructive size-5" />
              Interrompre la création ?
            </DialogTitle>
            <DialogDescription>
              Voulez-vous interrompre la création de votre annonce ? Toutes les
              informations et les photos ajoutées seront supprimées.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDiscarding}
              onClick={() => setExitDialogOpen(false)}
            >
              Continuer mon annonce
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDiscarding}
              onClick={discardDraft}
            >
              {isDiscarding ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              {isDiscarding ? "Suppression…" : "Quitter et supprimer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SellPage() {
  return (
    <Suspense>
      <SellPageInner />
    </Suspense>
  );
}
