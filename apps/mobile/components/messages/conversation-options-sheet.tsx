import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  findNodeHandle,
  Pressable,
  View,
} from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Archive, BellOff, Flag, ShieldBan } from "lucide-react-native";
import { queryKeys } from "@deckdealr/shared";
import {
  blockUser,
  reportConversation,
  setConversationSettings,
} from "@/lib/api/conversations";
import { Sheet, Text, toast } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";

export function ConversationOptionsSheet({
  open,
  onClose,
  conversationId,
  otherUserId,
  otherUsername,
  isArchived,
  isMuted,
}: {
  open: boolean;
  onClose: () => void;
  conversationId: string;
  otherUserId: string;
  otherUsername: string;
  isArchived: boolean;
  isMuted: boolean;
}) {
  const foreground = useThemeColor("foreground");
  const destructive = useThemeColor("destructive");
  const queryClient = useQueryClient();
  const headingRef = useRef<View>(null);
  const didFocusRef = useRef(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    if (!open) didFocusRef.current = false;
  }, [open]);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.conversations.list(),
    });

  const run = async (
    action: () => Promise<void>,
    success: string,
    afterSuccess?: () => void,
    actionName = success,
  ) => {
    setBusyAction(actionName);
    try {
      await action();
      await invalidate();
      toast.success(success);
      onClose();
      afterSuccess?.();
    } catch {
      toast.error("Action impossible pour le moment");
    } finally {
      setBusyAction(null);
    }
  };

  const confirmBlock = () => {
    Alert.alert(
      `Bloquer ${otherUsername} ?`,
      "Cette personne ne pourra plus vous contacter et vous quitterez cette conversation. Le déblocage n’est pas encore disponible dans l’application.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Bloquer",
          style: "destructive",
          onPress: () =>
            void run(
              () => blockUser(otherUserId),
              "Utilisateur bloqué",
              () => router.replace("/(tabs)/inbox"),
              "block",
            ),
        },
      ],
    );
  };

  return (
    <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
      <View
        accessibilityViewIsModal
        importantForAccessibility="yes"
        className="gap-1 pb-2"
      >
        <View
          ref={headingRef}
          accessible
          accessibilityRole="header"
          accessibilityLabel={`Options de la conversation avec ${otherUsername}`}
          onLayout={() => {
            if (!open || didFocusRef.current) return;
            const node = findNodeHandle(headingRef.current);
            if (node) {
              didFocusRef.current = true;
              AccessibilityInfo.setAccessibilityFocus(node);
            }
          }}
        >
          <Text className="px-2 pb-2 text-lg font-semibold">
            Options de la conversation
          </Text>
        </View>
        <Option
          icon={<BellOff size={20} color={foreground} />}
          label={isMuted ? "Réactiver les notifications" : "Mettre en sourdine"}
          disabled={busyAction !== null}
          busy={busyAction === "mute"}
          onPress={() =>
            void run(
              () =>
                setConversationSettings(conversationId, {
                  mutedUntil: isMuted
                    ? null
                    : new Date(
                        Date.now() + 10 * 365 * 24 * 60 * 60 * 1_000,
                      ).toISOString(),
                }),
              "Préférences mises à jour",
              undefined,
              "mute",
            )
          }
        />
        <Option
          icon={<Archive size={20} color={foreground} />}
          label={isArchived ? "Désarchiver" : "Archiver"}
          disabled={busyAction !== null}
          busy={busyAction === "archive"}
          onPress={() =>
            void run(
              () =>
                setConversationSettings(conversationId, {
                  archived: !isArchived,
                }),
              "Conversation mise à jour",
              () => router.replace("/(tabs)/inbox"),
              "archive",
            )
          }
        />
        <Option
          icon={<Flag size={20} color={foreground} />}
          label="Signaler la conversation"
          disabled={busyAction !== null}
          busy={busyAction === "report"}
          onPress={() =>
            void run(
              () => reportConversation(conversationId, "inappropriate"),
              "Signalement transmis à la modération",
              undefined,
              "report",
            )
          }
        />
        <Option
          icon={<ShieldBan size={20} color={destructive} />}
          label={`Bloquer ${otherUsername}`}
          destructive
          disabled={busyAction !== null}
          busy={busyAction === "block"}
          onPress={confirmBlock}
        />
      </View>
    </Sheet>
  );
}

function Option({
  icon,
  label,
  onPress,
  destructive = false,
  disabled = false,
  busy = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={busy ? `${label}, en cours` : label}
      accessibilityState={{ disabled, busy }}
      className="min-h-12 flex-row items-center gap-3 rounded-xl px-2 py-3 active:bg-muted/60"
    >
      {busy ? <ActivityIndicator /> : icon}
      <Text
        className={destructive ? "text-base text-destructive" : "text-base"}
      >
        {label}
      </Text>
    </Pressable>
  );
}
