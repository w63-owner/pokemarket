import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  findNodeHandle,
  Pressable,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Copy, Flag, Reply } from "lucide-react-native";
import type { Message } from "@deckdealr/shared";
import { Sheet, Text, toast } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { useThemeColor } from "@/lib/theme-colors";

interface MessageActionsSheetProps {
  /** The message the user long-pressed, or null when the sheet is closed. */
  message: Message | null;
  onClose: () => void;
  onReply: (message: Message) => void;
  onReport: (message: Message) => void;
}

interface ActionRowProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}

function ActionRow({
  icon,
  label,
  onPress,
  disabled = false,
  busy = false,
}: ActionRowProps) {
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
      <Text className="text-base text-foreground">{label}</Text>
    </Pressable>
  );
}

export function MessageActionsSheet({
  message,
  onClose,
  onReply,
  onReport,
}: MessageActionsSheetProps) {
  const fg = useThemeColor("foreground");
  const isText = !!message && message.message_type === "text";
  const headingRef = useRef<View>(null);
  const didFocusRef = useRef(false);
  const [isCopying, setIsCopying] = useState(false);

  useEffect(() => {
    if (!message) didFocusRef.current = false;
  }, [message]);

  const handleCopy = async () => {
    if (!message?.content) return;
    setIsCopying(true);
    try {
      await Clipboard.setStringAsync(message.content);
      haptic("tap");
      toast.success("Copié");
      onClose();
    } catch {
      toast.error("Impossible de copier le texte");
    } finally {
      setIsCopying(false);
    }
  };

  const handleReply = () => {
    if (!message) return;
    haptic("tap");
    onReply(message);
    onClose();
  };

  const handleReport = () => {
    if (!message) return;
    haptic("tap");
    onReport(message);
    onClose();
  };

  return (
    <Sheet open={!!message} onOpenChange={(o) => !o && onClose()}>
      <View
        accessibilityViewIsModal
        importantForAccessibility="yes"
        className="gap-1 pb-2"
      >
        <View
          ref={headingRef}
          accessible
          accessibilityRole="header"
          accessibilityLabel="Actions du message"
          onLayout={() => {
            if (!message || didFocusRef.current) return;
            const node = findNodeHandle(headingRef.current);
            if (node) {
              didFocusRef.current = true;
              AccessibilityInfo.setAccessibilityFocus(node);
            }
          }}
        >
          <Text className="px-2 pb-2 text-lg font-semibold">
            Actions du message
          </Text>
        </View>
        <ActionRow
          icon={<Reply size={20} color={fg} />}
          label="Répondre"
          onPress={handleReply}
          disabled={isCopying}
        />
        {isText ? (
          <ActionRow
            icon={<Copy size={20} color={fg} />}
            label="Copier le texte"
            onPress={handleCopy}
            disabled={isCopying}
            busy={isCopying}
          />
        ) : null}
        <ActionRow
          icon={<Flag size={20} color={fg} />}
          label="Signaler ce message"
          onPress={handleReport}
          disabled={isCopying}
        />
      </View>
    </Sheet>
  );
}
