import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { MotiView } from "moti";
import Animated from "react-native-reanimated";
import {
  Bell,
  CreditCard,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  Heart,
  Info,
  Layers,
  ListChecks,
  LogOut,
  Moon,
  Receipt,
  Scale,
  ShieldCheck,
  Sun,
  Tag,
  TrendingUp,
  User as UserIcon,
  Wallet,
} from "lucide-react-native";
import {
  formatPrice,
  queryKeys,
  type CollectionSummaryResponse,
} from "@deckdealr/shared";
import { api } from "@/lib/api/client";
import {
  Avatar,
  Button,
  Card,
  Skeleton,
  Switch,
  Text,
  toast,
} from "@/components/ui";
import { TabHeader } from "@/components/layout";
import { AuthRequired, ErrorState } from "@/components/shared";
import { useAuth } from "@/hooks/use-auth";
import { useMyProfile } from "@/hooks/use-profile";
import {
  disableBiometry,
  enableBiometryForCurrentSession,
  getBiometryCapability,
  isBiometryEnabled,
} from "@/lib/biometry";
import { tapScale } from "@/lib/motion";
import { transactionRoutes } from "@/lib/routes/orders";
import { useEffectiveTheme, useThemeStore } from "@/lib/stores/theme";
import { useThemeColor } from "@/lib/theme-colors";

const HIDE_AMOUNTS_KEY = "deckdealr.collection.hideAmounts";

const accountItems = [
  { icon: Layers, label: "Ma collection", href: "/profile/collection" },
  { icon: UserIcon, label: "Mon profil", href: "/profile/edit" },
  { icon: ListChecks, label: "Mes annonces", href: "/profile/listings" },
  { icon: Tag, label: "Mes offres", href: "/offers" },
  { icon: Heart, label: "Favoris", href: "/favorites" },
  {
    icon: Receipt,
    label: "Mes achats / ventes",
    href: transactionRoutes.list(),
  },
  { icon: Wallet, label: "Mon portefeuille", href: "/wallet" },
  { icon: CreditCard, label: "Moyens de paiement", href: "/profile/payments" },
  { icon: Bell, label: "Notifications", href: "/profile/notifications" },
  { icon: TrendingUp, label: "Cote des cartes", href: "/price-checking" },
] as const;

const legalItems = [
  { icon: FileText, label: "CGV", href: "/legal/cgv" },
  { icon: Scale, label: "CGU", href: "/legal/cgu" },
  { icon: ShieldCheck, label: "Confidentialité", href: "/legal/privacy" },
  { icon: Info, label: "Mentions légales", href: "/legal/mentions" },
] as const;

export default function ProfileScreen() {
  const { user, loading: authLoading, signOut } = useAuth();
  const {
    data: profile,
    isLoading,
    isError,
    refetch: refetchProfile,
  } = useMyProfile();

  const effectiveTheme = useEffectiveTheme();
  const setThemePreference = useThemeStore((s) => s.setPreference);

  const iconForeground = useThemeColor("foreground");
  const iconMuted = useThemeColor("mutedForeground");
  const destructive = useThemeColor("destructive");
  const primary = useThemeColor("primary");

  const [hideAmounts, setHideAmounts] = useState(false);

  const {
    data: collectionSummary,
    isLoading: collectionLoading,
    isError: collectionError,
    refetch: refetchCollection,
  } = useQuery({
    queryKey: queryKeys.collection.summary(),
    queryFn: () =>
      api.get<CollectionSummaryResponse>("/api/collection/summary"),
    enabled: !!user,
    staleTime: 30_000,
  });

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(HIDE_AMOUNTS_KEY)
      .then((value) => {
        if (!cancelled) setHideAmounts(value === "1");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      void refetchCollection();
      AsyncStorage.getItem(HIDE_AMOUNTS_KEY)
        .then((value) => {
          setHideAmounts(value === "1");
        })
        .catch(() => undefined);
    }, [refetchCollection, user]),
  );

  const toggleHideAmounts = async () => {
    const next = !hideAmounts;
    setHideAmounts(next);
    await AsyncStorage.setItem(HIDE_AMOUNTS_KEY, next ? "1" : "0").catch(
      () => undefined,
    );
  };

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("Biométrie");
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([isBiometryEnabled(), getBiometryCapability()]).then(
      ([enabled, capability]) => {
        if (cancelled) return;
        setBiometricEnabled(enabled);
        setBiometricLabel(capability.label);
        setBiometricSupported(capability.hasHardware && capability.isEnrolled);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleBiometric = async (next: boolean) => {
    setBiometricBusy(true);
    try {
      if (next) {
        const result = await enableBiometryForCurrentSession();
        if (result.ok) {
          setBiometricEnabled(true);
          toast.success(`${biometricLabel} activé`);
        } else {
          toast.error("Activation impossible", result.reason);
        }
      } else {
        await disableBiometry();
        setBiometricEnabled(false);
        toast.success(`${biometricLabel} désactivé`);
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  // Never render the profile content while we don't have a confirmed
  // authenticated user — otherwise the profile card / menu rows would
  // flash for a frame before the AuthRequired empty state appears.
  if (!user) {
    return (
      <View className="flex-1 bg-background">
        <TabHeader title="Profil" />
        {authLoading ? null : (
          <View className="flex-1 items-center justify-center">
            <AuthRequired
              icon={<UserIcon size={28} color={primary} />}
              title="Connecte-toi pour accéder à tes informations"
              description="Retrouve ton profil, tes annonces, ton portefeuille et tes paramètres."
            />
          </View>
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <TabHeader title="Profil" />
      <Animated.ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card>
          {isLoading ? (
            <View className="flex-row items-center gap-3">
              <Skeleton className="h-16 w-16 rounded-full" />
              <View className="flex-1 gap-2">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </View>
            </View>
          ) : isError || !profile ? (
            <ErrorState
              title="Profil indisponible"
              description="Impossible de charger tes informations."
              action={{
                label: "Réessayer",
                onPress: () => void refetchProfile(),
              }}
            />
          ) : (
            <View className="flex-row items-center gap-3">
              <Avatar
                uri={profile.avatar_url}
                fallback={profile.username ?? user?.email ?? "?"}
                size={64}
              />
              <View className="flex-1">
                <Text variant="h4">@{profile.username ?? "—"}</Text>
                <Text variant="muted">{user?.email}</Text>
              </View>
            </View>
          )}
        </Card>

        <CollectionSummaryCard
          isLoading={collectionLoading}
          isError={collectionError}
          summary={collectionSummary}
          hideAmounts={hideAmounts}
          onToggleHideAmounts={() => void toggleHideAmounts()}
          onRetry={() => void refetchCollection()}
          iconColor={iconForeground}
          mutedColor={iconMuted}
          primaryColor={primary}
        />

        <MenuList>
          {accountItems.map((item, idx) => {
            const Icon = item.icon;
            const isLast = idx === accountItems.length - 1;
            return (
              <MenuRow
                key={item.href}
                icon={<Icon size={20} color={iconForeground} />}
                label={item.label}
                onPress={() => router.push(item.href as never)}
                isLast={isLast}
                chevronColor={iconMuted}
              />
            );
          })}
        </MenuList>

        <Card>
          <View className="flex-row items-center gap-3">
            {effectiveTheme === "dark" ? (
              <Moon size={20} color={iconForeground} />
            ) : (
              <Sun size={20} color={iconForeground} />
            )}
            <View className="flex-1">
              <Text className="font-semibold">Mode sombre</Text>
              <Text variant="muted" className="text-xs">
                {effectiveTheme === "dark" ? "Activé" : "Désactivé"}
              </Text>
            </View>
            <Switch
              checked={effectiveTheme === "dark"}
              onCheckedChange={(checked) =>
                setThemePreference(checked ? "dark" : "light")
              }
            />
          </View>
        </Card>

        {biometricSupported ? (
          <Card>
            <View className="flex-row items-center gap-3">
              <Fingerprint size={20} color={iconForeground} />
              <View className="flex-1">
                <Text className="font-semibold">
                  Connexion par {biometricLabel}
                </Text>
                <Text variant="muted" className="text-xs">
                  Déverrouille l&apos;app sans saisir ton mot de passe.
                </Text>
              </View>
              <Switch
                checked={biometricEnabled}
                onCheckedChange={handleToggleBiometric}
                disabled={biometricBusy}
              />
            </View>
          </Card>
        ) : null}

        <View className="overflow-hidden rounded-2xl border border-destructive/20 bg-card">
          <Button
            variant="ghost"
            onPress={async () => {
              await signOut();
              router.replace("/(auth)/login");
            }}
            leftIcon={<LogOut size={18} color={destructive} />}
            className="h-12 w-full rounded-2xl"
          >
            <Text className="font-semibold text-destructive">
              Se déconnecter
            </Text>
          </Button>
        </View>

        <View className="gap-2">
          <Text
            variant="caption"
            className="px-1 uppercase tracking-wider text-muted-foreground"
          >
            Informations légales
          </Text>
          <MenuList>
            {legalItems.map((item, idx) => {
              const Icon = item.icon;
              const isLast = idx === legalItems.length - 1;
              return (
                <MenuRow
                  key={item.href}
                  icon={<Icon size={20} color={iconForeground} />}
                  label={item.label}
                  onPress={() => router.push(item.href as never)}
                  isLast={isLast}
                  chevronColor={iconMuted}
                />
              );
            })}
          </MenuList>
        </View>

        <Text variant="caption" className="text-center">
          {`© ${new Date().getFullYear()} Nerio Invest SAS — TheDeckDealr. Tous droits réservés.`}
        </Text>
      </Animated.ScrollView>
    </View>
  );
}

function maskAmount(hide: boolean, value: string): string {
  return hide ? "••••••" : value;
}

function CollectionSummaryCard({
  isLoading,
  isError,
  summary,
  hideAmounts,
  onToggleHideAmounts,
  onRetry,
  iconColor,
  mutedColor,
  primaryColor,
}: {
  isLoading: boolean;
  isError: boolean;
  summary: CollectionSummaryResponse | undefined;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
  onRetry: () => void;
  iconColor: string;
  mutedColor: string;
  primaryColor: string;
}) {
  if (isLoading) {
    return (
      <Card className="gap-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-24" />
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <ErrorState
          title="Collection indisponible"
          description="Impossible de charger le résumé de votre collection."
          action={{ label: "Réessayer", onPress: onRetry }}
        />
      </Card>
    );
  }

  const hasCollection = summary?.has_collection === true;
  const totals = summary?.totals;
  const change = totals?.change_7d_percent;
  const changeLabel =
    change == null
      ? null
      : `${change > 0 ? "+" : ""}${change.toFixed(1).replace(".", ",")} % sur 7 jours`;

  return (
    <Pressable
      onPress={() => router.push("/profile/collection" as never)}
      accessibilityRole="button"
      accessibilityLabel="Ouvrir ma collection"
    >
      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Layers size={18} color={primaryColor} />
            <Text className="font-semibold">Ma collection</Text>
          </View>
          {hasCollection ? (
            <Pressable
              onPress={onToggleHideAmounts}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={
                hideAmounts ? "Afficher les montants" : "Masquer les montants"
              }
              className="h-10 w-10 items-center justify-center rounded-full"
            >
              {hideAmounts ? (
                <EyeOff size={18} color={mutedColor} />
              ) : (
                <Eye size={18} color={iconColor} />
              )}
            </Pressable>
          ) : (
            <ChevronRight size={18} color={mutedColor} />
          )}
        </View>

        {hasCollection && totals ? (
          <View className="gap-1">
            <Text variant="caption">Valeur estimée</Text>
            <Text className="text-3xl font-bold text-primary">
              {maskAmount(hideAmounts, formatPrice(totals.estimated_value))}
            </Text>
            <Text variant="muted">
              {totals.copy_count} exemplaire{totals.copy_count > 1 ? "s" : ""}
              {totals.group_count
                ? ` · ${totals.group_count} carte${totals.group_count > 1 ? "s" : ""}`
                : ""}
            </Text>
            {changeLabel ? (
              <Text variant="caption">
                {hideAmounts ? "Variation masquée" : changeLabel}
              </Text>
            ) : null}
          </View>
        ) : (
          <View className="gap-3">
            <Text variant="muted">Suivez la valeur de vos cartes</Text>
            <Button
              onPress={() => router.push("/profile/collection" as never)}
              className="self-start"
            >
              Commencer
            </Button>
          </View>
        )}
      </Card>
    </Pressable>
  );
}

function MenuList({ children }: { children: React.ReactNode }) {
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-card">
      {children}
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  isLast,
  chevronColor,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  isLast: boolean;
  chevronColor: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={isLast ? "" : "border-b border-border"}
    >
      {({ pressed }) => (
        <MotiView
          animate={tapScale.animate(pressed)}
          transition={tapScale.transition}
          className={`flex-row items-center justify-between px-4 py-3.5 ${
            pressed ? "bg-muted" : ""
          }`}
        >
          <View className="flex-row items-center gap-3">
            {icon}
            <Text>{label}</Text>
          </View>
          <ChevronRight size={18} color={chevronColor} />
        </MotiView>
      )}
    </Pressable>
  );
}
