import { useCallback, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  View,
  type AccessibilityState,
} from "react-native";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { BlurView } from "expo-blur";
import { MotiView } from "moti";
import { Heart, Share2, ShieldCheck } from "lucide-react-native";
import { useMutation } from "@tanstack/react-query";
import {
  CONDITION_LABELS,
  formatPrice,
  formatRelativeDate,
  type CardCondition,
} from "@deckdealr/shared";
import { SafeAreaView } from "react-native-safe-area-context";

import { useListing, useSellerReputation } from "@/hooks/use-listings";
import {
  useFavoriteListingIds,
  useToggleFavorite,
} from "@/hooks/use-favorites";
import { useAuth } from "@/hooks/use-auth";
import { fetchOrCreateConversation } from "@/lib/api/conversations";
import { ImageCarousel } from "@/components/listing/image-carousel";
import { SellerBlock } from "@/components/listing/seller-block";
import { ListingActions } from "@/components/listing/listing-actions";
import { PriceHistoryChart } from "@/components/listing/price-history-chart";
import { AddToCollectionCta } from "@/components/price-checking/add-to-collection-cta";
import { ReportDialog } from "@/components/listing/report-dialog";
import { MobileHeader } from "@/components/layout/mobile-header";
import { ErrorState } from "@/components/shared";
import { Badge, Skeleton, Text, toast } from "@/components/ui";
import { useEffectiveTheme } from "@/lib/stores/theme";
import { useThemeColor } from "@/lib/theme-colors";
import { haptic } from "@/lib/haptics";
import { tapScale } from "@/lib/motion";
import { env } from "@/lib/env";
import { loginHref } from "@/lib/routes/return-to";

export default function ListingScreen() {
  const { id: rawId } = useLocalSearchParams<{
    id?: string | string[];
  }>();
  const id = Array.isArray(rawId) ? (rawId[0] ?? "") : (rawId ?? "");
  const { data: listing, isLoading, isError, refetch } = useListing(id);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const { user } = useAuth();
  const { data: favIds = [] } = useFavoriteListingIds();
  const { data: reputation } = useSellerReputation(listing?.seller_id);
  const toggleFavorite = useToggleFavorite();
  const isFavorite = favIds.includes(id);
  const primary = useThemeColor("primary");

  useFocusEffect(
    useCallback(() => {
      if (!id || listing?.status === "SOLD") return;

      const interval = setInterval(() => {
        void refetch();
      }, 30_000);

      return () => clearInterval(interval);
    }, [id, listing?.status, refetch]),
  );

  const handleRefresh = useCallback(async () => {
    setIsPullRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsPullRefreshing(false);
    }
  }, [refetch]);

  const contactMutation = useMutation({
    mutationFn: (listingId: string) => fetchOrCreateConversation(listingId),
    onSuccess: (conversationId) => {
      router.push(`/inbox/${conversationId}`);
    },
    onError: () => toast.error("Impossible d'ouvrir la conversation"),
  });

  const handleShare = async () => {
    if (!listing) return;
    const base = (env.WEB_APP_URL ?? env.API_URL).replace(/\/$/, "");
    const url = `${base}/listing/${listing.id}`;
    const priceLabel = formatPrice(listing.display_price ?? 0);
    try {
      await Share.share({
        title: listing.title,
        message: `${listing.title} — ${priceLabel} sur TheDeckDealr : ${url}`,
        url,
      });
    } catch {
      // User cancelled or platform error – nothing to surface.
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-background">
        <Stack.Screen options={{ headerShown: false }} />
        <MobileHeader title="Annonce" fallbackHref="/(tabs)" />
        {/* Hero — matches the carousel aspect ratio (Pokémon TCG: 63x88 ≈ 0.72) so
            there is no layout shift when the image loads. */}
        <Skeleton className="w-full" style={{ aspectRatio: 0.72 }} />
        <View className="gap-3 p-4">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </View>
      </View>
    );
  }

  if (!id || isError || !listing) {
    return (
      <View className="flex-1 bg-background">
        <Stack.Screen options={{ headerShown: false }} />
        <MobileHeader title="Annonce indisponible" fallbackHref="/(tabs)" />
        <View className="flex-1 justify-center px-4">
          <ErrorState
            variant="card"
            title="Impossible de charger l’annonce"
            description={
              !id
                ? "Le lien de cette annonce est invalide."
                : "Vérifiez votre connexion puis réessayez."
            }
            action={
              id
                ? {
                    label: "Réessayer",
                    onPress: () => void refetch(),
                  }
                : undefined
            }
          />
        </View>
      </View>
    );
  }

  const images = [listing.cover_image_url, listing.back_image_url].filter(
    Boolean,
  ) as string[];

  const isOwner = !!user && user.id === listing.seller_id;
  const sellerRating =
    reputation && reputation.reviewCount > 0 ? reputation.avgRating : null;
  const sellerReviewCount = reputation?.reviewCount ?? 0;
  const conditionLabel = listing.condition
    ? (CONDITION_LABELS[listing.condition as CardCondition] ??
      listing.condition)
    : null;
  const reservedForViewer =
    listing.status === "RESERVED" && !!user && listing.reserved_for === user.id;
  const canBuy = listing.status === "ACTIVE" || reservedForViewer;
  const priceBeforeShipping = reservedForViewer
    ? (listing.reserved_price ?? listing.display_price ?? 0)
    : (listing.display_price ?? 0);

  const handleContact = () => {
    if (!user) {
      router.push(loginHref(`/listing/${id}`));
      return;
    }
    if (user.id === listing.seller_id) return;
    contactMutation.mutate(listing.id);
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={isPullRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={primary}
            colors={[primary]}
          />
        }
      >
        <View className="relative">
          <ImageCarousel images={images} />
          <MobileHeader
            variant="transparent"
            fallbackHref="/(tabs)"
            rightAction={
              <View className="flex-row gap-2">
                <OverlayIconButton
                  onPress={() => {
                    haptic("tap");
                    if (!user) {
                      router.push(loginHref(`/listing/${id}`));
                      return;
                    }
                    toggleFavorite.mutate({ listingId: id, isFavorite });
                  }}
                  disabled={toggleFavorite.isPending}
                  accessibilityLabel={
                    isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"
                  }
                  accessibilityState={{
                    selected: isFavorite,
                    busy: toggleFavorite.isPending,
                  }}
                >
                  <Heart
                    size={20}
                    color={primary}
                    fill={isFavorite ? primary : "transparent"}
                  />
                </OverlayIconButton>
                <OverlayIconButton
                  onPress={() => {
                    haptic("tap");
                    void handleShare();
                  }}
                  accessibilityLabel="Partager"
                >
                  <Share2 size={18} color="#fff" />
                </OverlayIconButton>
              </View>
            }
          />
        </View>

        <View className="gap-4 p-4">
          <View className="gap-1">
            {listing.is_graded && listing.grading_company ? (
              <Badge variant="secondary">
                {`${listing.grading_company} ${listing.grade_note ?? ""}`}
              </Badge>
            ) : null}
            <Text variant="h3">{listing.title}</Text>
            <View className="mt-1 flex-row items-baseline gap-2">
              <Text className="text-3xl font-bold text-primary">
                {formatPrice(listing.display_price ?? 0)}
              </Text>
              {listing.created_at ? (
                <Text variant="caption">
                  Mise en ligne {formatRelativeDate(listing.created_at)}
                </Text>
              ) : null}
            </View>
          </View>

          <SellerBlock
            username={listing.seller.username ?? "vendeur"}
            avatarUrl={listing.seller.avatar_url}
            rating={sellerRating}
            reviewCount={sellerReviewCount}
            kycStatus={listing.seller.kyc_status}
            city={listing.seller.city}
            countryCode={listing.seller.country_code}
          />

          {listing.description ? (
            <View className="rounded-2xl border border-border bg-card p-4">
              <Text className="font-semibold">Description du vendeur</Text>
              <Text className="mt-2 leading-6" selectable>
                {listing.description}
              </Text>
            </View>
          ) : null}

          {listing.condition ? (
            <View className="rounded-2xl border border-border bg-card p-4">
              <Text variant="caption">État</Text>
              <Text className="mt-1 font-semibold">{conditionLabel}</Text>
            </View>
          ) : null}

          {listing.card_series ||
          listing.card_block ||
          listing.card_number ||
          listing.card_language ||
          listing.card_rarity ||
          listing.card_illustrator ? (
            <View className="rounded-2xl border border-border bg-card p-4">
              <Text variant="caption">Détails carte</Text>
              {listing.card_language || listing.card_rarity ? (
                <View className="mt-2 flex-row flex-wrap gap-2">
                  {listing.card_language ? (
                    <Badge variant="secondary">{listing.card_language}</Badge>
                  ) : null}
                  {listing.card_rarity ? (
                    <Badge variant="secondary">{listing.card_rarity}</Badge>
                  ) : null}
                </View>
              ) : null}
              {listing.card_series ? (
                <Text className="mt-2">Série : {listing.card_series}</Text>
              ) : null}
              {listing.card_block ? (
                <Text className="mt-1">Bloc : {listing.card_block}</Text>
              ) : null}
              {listing.card_number ? (
                <Text className="mt-1">N° : {listing.card_number}</Text>
              ) : null}
              {listing.card_illustrator ? (
                <Text className="mt-1">
                  Illustrateur : {listing.card_illustrator}
                </Text>
              ) : null}
            </View>
          ) : null}

          {listing.card_ref_id ? (
            <PriceHistoryChart
              cardKey={listing.card_ref_id}
              condition={listing.condition}
              language={listing.card_language}
              isGraded={listing.is_graded ?? false}
              variant={
                listing.card_variant === "holo" ||
                listing.card_variant === "normal"
                  ? listing.card_variant
                  : "normal"
              }
            />
          ) : null}

          {listing.card_ref_id ? (
            <AddToCollectionCta
              cardKey={listing.card_ref_id}
              variant={
                listing.card_variant === "holo" ||
                listing.card_variant === "normal"
                  ? listing.card_variant
                  : "normal"
              }
              condition={listing.condition}
              isGraded={listing.is_graded ?? false}
              gradingCompany={listing.grading_company}
              gradeNote={listing.grade_note}
              returnTo={`/listing/${id}`}
              prompt="Vous avez cette carte ? Ajoutez-la à votre collection pour en suivre la valeur."
            />
          ) : null}

          {!isOwner ? (
            <View className="mt-2 flex-row justify-end">
              <ReportDialog listingId={listing.id} />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <SafeAreaView
        edges={["bottom"]}
        className="border-t border-border bg-card"
      >
        <View className="px-4 py-3">
          {!isOwner && canBuy ? (
            <View className="mb-3 gap-1.5">
              <View className="flex-row items-center gap-1.5">
                <ShieldCheck size={15} color={primary} />
                <Text variant="caption">
                  Protection acheteur incluse dans le prix affiché
                </Text>
              </View>
              <View className="flex-row items-end justify-between gap-3">
                <Text variant="caption" className="flex-1">
                  Livraison calculée selon l’adresse au paiement
                </Text>
                <View className="items-end">
                  <Text variant="caption">Total avant livraison</Text>
                  <Text className="font-bold">
                    {formatPrice(priceBeforeShipping)}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
          <ListingActions
            listing={listing}
            viewerId={user?.id ?? null}
            onContact={handleContact}
            contactLoading={contactMutation.isPending}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

/**
 * Glassy circular icon button used by the listing-detail header. Mirrors
 * the back-button overlay variant so all three CTAs (back / favorite /
 * share) share the same visual language over the cover photo.
 */
function OverlayIconButton({
  children,
  onPress,
  accessibilityLabel,
  accessibilityState,
  disabled,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
  disabled?: boolean;
}) {
  const theme = useEffectiveTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      className="h-12 w-12"
    >
      {({ pressed }) => (
        <MotiView
          animate={tapScale.animate(pressed)}
          transition={tapScale.transition}
        >
          {Platform.OS === "ios" ? (
            <BlurView
              intensity={30}
              tint={theme === "dark" ? "dark" : "light"}
              style={{
                height: 48,
                width: 48,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                backgroundColor: "rgba(0,0,0,0.30)",
              }}
            >
              {children}
            </BlurView>
          ) : (
            <View
              style={{
                height: 48,
                width: 48,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(0,0,0,0.40)",
              }}
            >
              {children}
            </View>
          )}
        </MotiView>
      )}
    </Pressable>
  );
}
