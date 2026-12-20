import { useEffect, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { MotiView } from "moti";
import ConfettiCannon from "react-native-confetti-cannon";
import {
  CheckCircle2,
  Clock3,
  Home,
  MessageCircle,
  ShoppingBag,
  Sparkles,
} from "lucide-react-native";
import { formatPrice, queryKeys } from "@deckdealr/shared";

import {
  fetchTransactionForBuyer,
  reconcileMobileOrder,
} from "@/lib/api/checkout";
import { Button, Skeleton, Text } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { spring, useReducedMotionSafe } from "@/lib/motion";
import { supabase } from "@/lib/supabase";
import { useThemeColors } from "@/lib/theme-colors";

// Brand-tinted palette for the confetti burst — mirrors the web
// `canvas-confetti` colours used on the success page.
const CONFETTI_COLORS = [
  "#E63946", // brand red
  "#F4A261", // brand accent (orange)
  "#FFD166", // warm yellow
  "#06D6A0", // success green
  "#118AB2", // brand secondary blue
];

const STATUS_COPY: Record<string, { title: string; description: string }> = {
  PENDING_PAYMENT: {
    title: "Paiement en cours de validation",
    description:
      "Nous attendons la confirmation définitive du prestataire de paiement. La commande n'est pas encore confirmée.",
  },
  PAID: {
    title: "Commande confirmée !",
    description: "Le paiement est confirmé. Le vendeur peut préparer l'envoi.",
  },
  SHIPPED: {
    title: "Commande expédiée",
    description:
      "Votre carte a été expédiée ! Vous recevrez bientôt votre colis.",
  },
  COMPLETED: {
    title: "Vente terminée",
    description: "Cette vente est terminée. Merci pour votre achat !",
  },
};

const FRESH_STATUSES = new Set(["PAID"]);

function getStatusCopy(status: string) {
  return (
    STATUS_COPY[status] ?? {
      title: "Détail de la commande",
      description: `Statut actuel : ${status.toLowerCase().replace("_", " ")}.`,
    }
  );
}

/**
 * Order success screen reached after Stripe PaymentSheet succeeds. The
 * webhook is what actually flips the transaction to PAID server-side, so we
 * poll the transaction with a
 * short interval until we observe the PAID status (or give up after 3
 * polls and show "Paiement en cours de validation").
 */
export default function OrderSuccessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pollCount, setPollCount] = useState(0);
  const { width: screenWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotionSafe();
  const [confettiVisible, setConfettiVisible] = useState(false);
  const colors = useThemeColors();
  const queryClient = useQueryClient();

  const {
    data: transaction,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["transactions", "buyer", id],
    queryFn: () => fetchTransactionForBuyer(id),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 1500;
      // Stop polling once we observe PAID — the webhook caught up.
      if (data.status !== "PENDING_PAYMENT") return false;
      // Webhook can lag a few seconds. We poll up to ~10 seconds, then
      // optimistically render the success UI anyway (the buyer's payment
      // was confirmed by Stripe client-side).
      return pollCount > 6 ? false : 1500;
    },
  });

  // The buyer↔seller conversation is created (or reused) server-side by
  // `finalizePaidTransaction`. We look it up so the success screen can offer
  // a direct "go to the conversation" CTA — the buyer's next step. The thread
  // can land a beat after PAID (webhook/reconcile lag), so we poll until it
  // resolves, then stop.
  const conversationQuery = useQuery({
    queryKey: ["order", "conversation", id],
    enabled:
      !!transaction?.listing_id &&
      !!transaction?.buyer_id &&
      !!transaction?.seller_id &&
      transaction.status !== "PENDING_PAYMENT",
    refetchInterval: (query) => (query.state.data ? false : 2000),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("id")
        .eq("listing_id", transaction!.listing_id)
        .eq("buyer_id", transaction!.buyer_id)
        .eq("seller_id", transaction!.seller_id)
        .maybeSingle();
      if (error) throw error;
      return data?.id ?? null;
    },
  });
  const conversationId = conversationQuery.data ?? null;

  // Server-side reconcile fallback. The mobile PaymentSheet flow uses
  // direct PaymentIntents, so the `payment_intent.succeeded` webhook is
  // what flips PENDING_PAYMENT → PAID. Webhooks can lag (especially in
  // local dev where `stripe listen` isn't always running), leaving the
  // buyer stuck on "En attente de paiement" in their purchases list.
  // Calling reconcile asks the server to query Stripe directly and run
  // the same finalize side-effects the webhook would. Idempotent: a
  // concurrent webhook still wins exactly-once via the atomic PAID
  // transition guard in `finalizePaidTransaction`.
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    reconcileMobileOrder(id)
      .then((res) => {
        if (cancelled) return;
        if (res.status === "PAID") {
          // Refresh the buyer's transaction immediately so the success UI
          // stops polling AND invalidate the purchases list so navigating
          // back to Profile → "Mes achats" doesn't show a stale
          // PENDING_PAYMENT badge.
          queryClient.invalidateQueries({
            queryKey: ["transactions", "buyer", id],
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.transactions.purchases(),
          });
        }
      })
      .catch(() => {
        // Best-effort — polling below will surface the eventual PAID
        // state once the webhook catches up.
      });
    return () => {
      cancelled = true;
    };
  }, [id, queryClient]);

  useEffect(() => {
    if (transaction?.status === "PENDING_PAYMENT") {
      const id = setTimeout(() => setPollCount((n) => n + 1), 1500);
      return () => clearTimeout(id);
    }
  }, [transaction]);

  // Success feedback is reserved for a server-observed paid state. A
  // client-side PaymentSheet result while the transaction is still pending
  // is deliberately not treated as confirmation.
  const successFiredRef = useRef(false);
  useEffect(() => {
    if (successFiredRef.current) return;
    if (transaction?.status === "PAID") {
      successFiredRef.current = true;
      haptic("success");
      if (!reduceMotion) setConfettiVisible(true);
    }
  }, [transaction?.status, reduceMotion]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="gap-3 p-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-6 w-2/3 self-center" />
          <Skeleton className="h-4 w-1/2 self-center" />
        </View>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="h3" className="text-center">
            Impossible de vérifier la commande
          </Text>
          <Text variant="muted" className="text-center">
            Aucun statut de succès ne sera affiché sans confirmation serveur.
          </Text>
          <Button onPress={() => void refetch()}>Réessayer</Button>
        </View>
      </SafeAreaView>
    );
  }

  if (!transaction) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="h3">Commande introuvable</Text>
          <Button
            variant="outline"
            onPress={() => router.replace("/(tabs)/profile" as never)}
          >
            Voir mes achats
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const rawStatus = transaction.status ?? "PENDING_PAYMENT";
  const isPending = rawStatus === "PENDING_PAYMENT";
  const isFresh = FRESH_STATUSES.has(rawStatus);
  const copy = getStatusCopy(rawStatus);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <Stack.Screen options={{ headerShown: false }} />
      {confettiVisible ? (
        // Top-centre cannon firing downward — frames the hero check icon.
        // `fadeOut` lets the particles dim into the background instead of
        // hard-clipping; `autoStart` triggers the burst as soon as the
        // node mounts (right after we set `confettiVisible = true`).
        <ConfettiCannon
          count={140}
          origin={{ x: screenWidth / 2, y: -20 }}
          explosionSpeed={420}
          fallSpeed={2600}
          fadeOut
          colors={CONFETTI_COLORS}
        />
      ) : null}
      <View className="flex-1 items-center justify-center px-6">
        <MotiView
          from={{ opacity: 0, scale: 0.8, translateY: 30 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={spring.gentle}
          className="w-full max-w-md items-center"
        >
          <MotiView
            from={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ ...spring.bouncy, delay: 200 }}
            className={
              isPending
                ? "mb-6 items-center justify-center rounded-full bg-muted p-5"
                : "mb-6 items-center justify-center rounded-full bg-primary/10 p-5"
            }
          >
            <View className="relative">
              {isPending ? (
                <Clock3
                  size={64}
                  color={colors.mutedForeground}
                  strokeWidth={1.5}
                />
              ) : (
                <CheckCircle2
                  size={64}
                  color={colors.primary}
                  strokeWidth={1.5}
                />
              )}
              {isFresh ? (
                <MotiView
                  from={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 500 }}
                  className="absolute -right-1 -top-1"
                >
                  <Sparkles size={24} color={colors.warning} />
                </MotiView>
              ) : null}
            </View>
          </MotiView>

          <Text variant="h2" className="mb-2 text-center">
            {copy.title}
          </Text>

          <Text variant="muted" className="mb-6 text-center">
            {isFresh
              ? `Votre paiement de ${formatPrice(transaction.total_amount)} est confirmé. Le vendeur sera notifié et préparera l'envoi de votre carte.`
              : copy.description}
          </Text>

          {transaction.listing_title ? (
            <View className="mb-6 w-full rounded-xl border border-border bg-muted/40 px-4 py-3">
              <Text variant="caption">Article</Text>
              <Text className="font-semibold">{transaction.listing_title}</Text>
            </View>
          ) : null}

          <View className="w-full gap-3">
            {conversationId ? (
              <Button
                size="lg"
                onPress={() => router.push(`/inbox/${conversationId}` as never)}
                leftIcon={
                  <MessageCircle size={18} color={colors.primaryForeground} />
                }
              >
                Accéder à la conversation
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="lg"
              onPress={() => router.replace("/(tabs)/profile" as never)}
              leftIcon={<ShoppingBag size={18} color={colors.foreground} />}
            >
              Voir mes achats
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onPress={() => router.replace("/(tabs)" as never)}
              leftIcon={<Home size={18} color={colors.foreground} />}
            >
              Retour à l&apos;accueil
            </Button>
          </View>
        </MotiView>
      </View>
    </SafeAreaView>
  );
}
