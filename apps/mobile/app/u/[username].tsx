import { View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { CalendarDays, MapPin, PackageOpen, Star } from "lucide-react-native";
import { countryCodeToFlag, regionDisplayName } from "@deckdealr/shared";

import { useAuth } from "@/hooks/use-auth";
import { usePublicProfile, useSellerReviews } from "@/hooks/use-profile";
import { useSellerListings } from "@/hooks/use-listings";
import { Button, Card, Skeleton, Text } from "@/components/ui";
import { MobileHeader } from "@/components/layout/mobile-header";
import { SellerReputationBadge } from "@/components/shared";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { ShareProfileButton } from "@/components/profile/share-profile-button";
import { FloatingFollowBar } from "@/components/profile/follow-button";
import { useThemeColor } from "@/lib/theme-colors";

export default function PublicProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { user } = useAuth();
  const profileQuery = usePublicProfile(username);
  const profile = profileQuery.data;
  const listingsQuery = useSellerListings(profile?.id ?? "");
  const reviewsQuery = useSellerReviews(profile?.id ?? "");
  const listings = listingsQuery.data ?? [];
  const reviews = reviewsQuery.data ?? [];

  const isOwnProfile = !!user && user.id === profile?.id;

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />

      <MobileHeader
        title={`@${username}`}
        rightAction={
          profile ? <ShareProfileButton username={profile.username} /> : null
        }
      />

      {profileQuery.isLoading ? (
        <View className="gap-3 p-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </View>
      ) : profileQuery.isError ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text variant="h3" className="text-center">
            Profil indisponible
          </Text>
          <Text variant="muted" className="mt-2 text-center">
            Impossible de charger ce vendeur. Vérifiez votre connexion.
          </Text>
          <Button
            variant="outline"
            className="mt-5"
            onPress={() => void profileQuery.refetch()}
          >
            Réessayer
          </Button>
        </View>
      ) : !profile ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text variant="h3" className="text-center">
            Vendeur introuvable
          </Text>
          <Text variant="muted" className="mt-2 text-center">
            Ce profil n’existe pas ou n’est plus disponible.
          </Text>
        </View>
      ) : (
        <>
          <View className="gap-3 bg-background px-4 pb-3 pt-4">
            <SellerReputationBadge
              avgRating={profile.avg_rating ?? 0}
              reviewCount={profile.review_count}
            />
            <SellerTrustSignals profile={profile} />
          </View>

          <ProfileTabs
            profile={profile}
            listings={listings}
            reviews={reviews}
            listingsLoading={listingsQuery.isLoading}
            listingsError={listingsQuery.isError}
            reviewsLoading={reviewsQuery.isLoading}
            reviewsError={reviewsQuery.isError}
            onRetryListings={() => void listingsQuery.refetch()}
            onRetryReviews={() => void reviewsQuery.refetch()}
          />

          {!isOwnProfile && user ? (
            <FloatingFollowBar sellerId={profile.id} />
          ) : null}
        </>
      )}
    </View>
  );
}

function SellerTrustSignals({
  profile,
}: {
  profile: NonNullable<ReturnType<typeof usePublicProfile>["data"]>;
}) {
  const muted = useThemeColor("mutedForeground");
  const memberSince = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString("fr-FR", {
        month: "short",
        year: "numeric",
      })
    : null;
  const location = profile.country_code
    ? `${countryCodeToFlag(profile.country_code)} ${regionDisplayName(
        profile.country_code,
        "fr",
      )}`
    : null;

  return (
    <Card className="gap-3">
      <Text className="text-sm font-semibold">Repères vendeur</Text>
      <View className="flex-row flex-wrap gap-2">
        <TrustSignal
          icon={<PackageOpen size={15} color={muted} />}
          label={`${profile.listing_count} annonce${
            profile.listing_count > 1 ? "s" : ""
          } active${profile.listing_count > 1 ? "s" : ""}`}
        />
        <TrustSignal
          icon={<Star size={15} color={muted} />}
          label={`${profile.review_count} avis`}
        />
        {memberSince ? (
          <TrustSignal
            icon={<CalendarDays size={15} color={muted} />}
            label={`Membre depuis ${memberSince}`}
          />
        ) : null}
        {location ? (
          <TrustSignal
            icon={<MapPin size={15} color={muted} />}
            label={location}
          />
        ) : null}
      </View>
    </Card>
  );
}

function TrustSignal({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <View className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-2">
      {icon}
      <Text className="text-xs font-medium">{label}</Text>
    </View>
  );
}
