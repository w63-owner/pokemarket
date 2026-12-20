import { useEffect, useState } from "react";
import { View } from "react-native";
import {
  KeyboardAvoidingView,
  useKeyboardState,
} from "react-native-keyboard-controller";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { CreditCard, ShieldCheck } from "lucide-react-native";
import {
  calcTotalBuyer,
  FEATURE_FLAGS,
  formatPrice,
  SHIPPING_COUNTRIES,
  type ShippingCountry,
} from "@deckdealr/shared";

import { useAuth } from "@/hooks/use-auth";
import { useListing } from "@/hooks/use-listings";
import { fetchShippingCost } from "@/lib/api/shipping";
import { fetchMyProfile } from "@/lib/api/profile";
import { usePayment } from "@/lib/payments";
import { transactionRoutes } from "@/lib/routes/orders";
import { useThemeColors } from "@/lib/theme-colors";
import { Button, FormScrollView, Skeleton, Text, toast } from "@/components/ui";
import { MobileHeader } from "@/components/layout";
import { OrderSummary } from "@/components/checkout/order-summary";
import { AddressForm } from "@/components/checkout/address-form";
import { FeatureGate } from "@/components/feature-flags/feature-gate";

function isSupportedCountry(value: string | null): value is ShippingCountry {
  return (
    value !== null && (SHIPPING_COUNTRIES as readonly string[]).includes(value)
  );
}

function CheckoutContent() {
  const { listingId } = useLocalSearchParams<{ listingId: string }>();
  const { user, loading: authLoading } = useAuth();
  const {
    data: listing,
    isLoading: listingLoading,
    isError: listingError,
    refetch: refetchListing,
  } = useListing(listingId);

  // Pre-fill from the buyer's profile address (canonical source). Falls back
  // to empty fields on first checkout — same behaviour as web.
  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: fetchMyProfile,
    enabled: !!user,
  });

  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState<ShippingCountry>("FR");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [hasHydrated, setHasHydrated] = useState(false);

  // Collapse the bottom safe-area when the keyboard is open: with edge-to-edge
  // enabled the home indicator / nav bar is occluded by the keyboard, so
  // reserving `insets.bottom` here would leave a visible empty strip
  // between the Pay button and the keyboard top.
  const insets = useSafeAreaInsets();
  const { isVisible: isKeyboardVisible } = useKeyboardState();
  const payBarBottomPadding = isKeyboardVisible ? 0 : insets.bottom;

  // Hydrate the form once when the profile arrives. Guarded so the user's
  // edits aren't overwritten by a late-arriving profile fetch.
  useEffect(() => {
    if (!profile || hasHydrated) return;
    if (isSupportedCountry(profile.country_code)) {
      setCountry(profile.country_code);
    }
    if (profile.address_line) setAddressLine(profile.address_line);
    if (profile.city) setCity(profile.city);
    if (profile.postal_code) setPostcode(profile.postal_code);
    setHasHydrated(true);
  }, [profile, hasHydrated]);

  const {
    data: shippingEstimate,
    isLoading: shippingLoading,
    isError: shippingError,
    refetch: refetchShipping,
  } = useQuery({
    queryKey: ["shipping", listing?.id ?? null, country],
    queryFn: () => fetchShippingCost(listing!.id, country),
    enabled: !!listing && !!user,
  });

  const { startPayment, isProcessing } = usePayment();
  const colors = useThemeColors();

  const isFormValid =
    fullName.trim().length >= 2 &&
    addressLine.trim().length > 0 &&
    city.trim().length > 0 &&
    postcode.trim().length > 0 &&
    !!shippingEstimate;

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/(auth)/login" as never);
    }
  }, [authLoading, user]);

  if (authLoading || listingLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="gap-3 p-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return null;
  }

  if (listingError) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="h3" className="text-center">
            Impossible de charger le paiement
          </Text>
          <Text variant="muted" className="text-center">
            Vérifiez votre connexion puis réessayez.
          </Text>
          <Button onPress={() => void refetchListing()}>Réessayer</Button>
        </View>
      </SafeAreaView>
    );
  }

  if (!listing) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="h3">Annonce introuvable</Text>
          <Button
            variant="outline"
            onPress={() => router.replace("/(tabs)" as never)}
          >
            Retour à l&apos;accueil
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const isReservedForMe =
    (listing.status === "RESERVED" || listing.status === "LOCKED") &&
    listing.reserved_for === user.id;
  const isActive = listing.status === "ACTIVE";

  if (user.id === listing.seller_id || (!isActive && !isReservedForMe)) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="h3" className="text-center">
            Achat indisponible
          </Text>
          <Text variant="muted" className="text-center">
            Cette annonce ne peut pas être achetée avec ce compte.
          </Text>
          <Button
            variant="outline"
            onPress={() => router.replace(`/listing/${listing.id}` as never)}
          >
            Retour à l&apos;annonce
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const effectivePrice = isReservedForMe
    ? (listing.reserved_price ?? listing.display_price)
    : listing.display_price;

  if (effectivePrice == null || effectivePrice < 0) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="h3" className="text-center">
            Prix indisponible
          </Text>
          <Text variant="muted" className="text-center">
            Le paiement est bloqué car le prix de cette annonce n&apos;est pas
            valide.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const total = shippingEstimate
    ? calcTotalBuyer(effectivePrice, shippingEstimate.amount)
    : null;

  async function handlePay() {
    if (!isFormValid || isProcessing || !shippingEstimate) return;
    if (!listing) return;

    const result = await startPayment({
      listing_id: listing.id,
      shipping_recipient_name: fullName.trim(),
      shipping_estimate_amount: shippingEstimate.amount,
      shipping_country: country,
      shipping_address_line: addressLine.trim(),
      shipping_address_city: city.trim(),
      shipping_address_postcode: postcode.trim(),
    });

    if (result.status === "succeeded") {
      router.replace(
        transactionRoutes.buyerSuccess(result.transactionId) as never,
      );
      return;
    }
    if (result.status === "cancelled") {
      // The user cancelled inside PaymentSheet — keep them on the checkout
      // screen so they can retry without losing their address. The backend
      // already created a PENDING_PAYMENT transaction; the cron job will
      // expire it after CHECKOUT_LOCK_MINUTES.
      return;
    }
    toast.error("Paiement impossible", result.error);
  }

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />

      <MobileHeader title="Paiement" fallbackHref={`/listing/${listing.id}`} />

      {/* `KeyboardAvoidingView` from `react-native-keyboard-controller`
          handles both iOS and Android edge-to-edge correctly — the legacy
          RN component is a no-op on Android when `behavior` isn't set.
          No `keyboardVerticalOffset`: the lib computes the KAV's window
          position itself, so any non-zero offset becomes a visible gap
          between the keyboard top and the bottom of the content. */}
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <FormScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 20 }}
        >
          <Text variant="muted">Finalisez votre achat en toute sécurité</Text>

          {shippingLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : shippingError || !shippingEstimate ? (
            <View className="gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
              <Text className="font-semibold text-destructive">
                Estimation de livraison indisponible
              </Text>
              <Text variant="muted">
                Le paiement reste bloqué tant que le serveur n&apos;a pas
                confirmé un montant de livraison.
              </Text>
              <Button variant="outline" onPress={() => void refetchShipping()}>
                Réessayer
              </Button>
            </View>
          ) : (
            <OrderSummary
              listing={{
                title: listing.title,
                cover_image_url: listing.cover_image_url,
                condition: listing.condition,
                is_graded: listing.is_graded ?? false,
                grading_company: listing.grading_company,
                grade_note: listing.grade_note,
                card_series: listing.card_series,
              }}
              effectivePrice={effectivePrice}
              shippingCost={shippingEstimate.amount}
            />
          )}

          <View className="gap-3 rounded-2xl border border-border bg-card p-4">
            <Text className="text-base font-semibold">
              Adresse de livraison
            </Text>
            <AddressForm
              fullName={fullName}
              country={country}
              addressLine={addressLine}
              city={city}
              postcode={postcode}
              onFullNameChange={setFullName}
              onCountryChange={setCountry}
              onAddressLineChange={setAddressLine}
              onCityChange={setCity}
              onPostcodeChange={setPostcode}
            />
          </View>

          <View className="flex-row items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
            <ShieldCheck size={20} color={colors.primary} />
            <Text className="flex-1 text-xs leading-5 text-muted-foreground">
              Votre paiement est sécurisé. Le montant vendeur reste en attente
              jusqu&apos;à confirmation de réception de la carte.
            </Text>
          </View>
        </FormScrollView>

        <View
          className="border-t border-border bg-card px-4 pt-3"
          style={{ paddingBottom: payBarBottomPadding + 12 }}
        >
          <Button
            size="lg"
            onPress={handlePay}
            disabled={!isFormValid || total === null}
            loading={isProcessing}
            leftIcon={<CreditCard size={20} color={colors.primaryForeground} />}
          >
            {total === null
              ? "Estimation requise"
              : `Payer ${formatPrice(total)}`}
          </Button>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

export default function CheckoutScreen() {
  return (
    <FeatureGate flag={FEATURE_FLAGS.CHECKOUT} name="Le paiement">
      <CheckoutContent />
    </FeatureGate>
  );
}
