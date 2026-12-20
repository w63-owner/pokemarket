import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { ImagePlus, Send, X } from "lucide-react-native";
import { MotiView } from "moti";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeyboardState } from "react-native-keyboard-controller";
import { LIMITS } from "@deckdealr/shared";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { spring } from "@/lib/motion";
import { toast } from "@/components/ui";
import type { ReplySnapshot } from "@/hooks/use-conversation-thread";
import { useThemeColors } from "@/lib/theme-colors";
import { QuotedMessage } from "./quoted-message";

const COMPRESSED_MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.85;

interface MessageInputProps {
  onSend: (content: string) => void;
  onSendImage?: (payload: {
    uri: string;
    contentType: "image/jpeg";
  }) => Promise<void> | void;
  disabled?: boolean;
  /** Active reply target — renders a quoted preview above the field. */
  replyingTo?: ReplySnapshot | null;
  onCancelReply?: () => void;
  currentUserId: string;
  otherUsername: string;
}

async function compressFromUri(uri: string): Promise<{ uri: string }> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: COMPRESSED_MAX_DIMENSION } }],
    {
      compress: JPEG_QUALITY,
      format: ImageManipulator.SaveFormat.JPEG,
    },
  );
  return { uri: result.uri };
}

export function MessageInput({
  onSend,
  onSendImage,
  disabled,
  replyingTo,
  onCancelReply,
  currentUserId,
  otherUsername,
}: MessageInputProps) {
  const [value, setValue] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  // Focus the field as soon as a reply target is selected from the menu.
  useEffect(() => {
    if (replyingTo) inputRef.current?.focus();
  }, [replyingTo]);
  // When the keyboard is open the system nav bar / home indicator sits
  // behind it, so we collapse the safe-area padding to keep the input
  // flush with the keyboard (otherwise the parent `KeyboardAvoidingView`
  // adds the full keyboard height *and* we reserve `insets.bottom` here,
  // producing a visible empty strip below the input).
  const { isVisible: isKeyboardVisible } = useKeyboardState();
  const bottomPadding = isKeyboardVisible
    ? 6
    : insets.bottom > 0
      ? insets.bottom
      : 8;

  const trimmed = value.trim();
  const canSend = trimmed.length > 0 && !disabled && !isUploading;
  const isBusy = !!disabled || isUploading;

  const handleSend = useCallback(() => {
    if (!canSend) return;
    haptic("tap");
    onSend(trimmed);
    setValue("");
  }, [canSend, onSend, trimmed]);

  // Tap on the ImagePlus button: gallery permission → pick → compress to
  // a 1600px-wide JPEG → hand the base64 payload off to the parent who
  // owns the storage upload + DB insert.
  const handlePickImage = useCallback(async () => {
    if (disabled || isUploading || !onSendImage) return;

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.error("Accès à la galerie refusé");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 1,
    });

    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];

    setIsUploading(true);
    try {
      const compressed = await compressFromUri(asset.uri);
      await onSendImage({
        uri: compressed.uri,
        contentType: "image/jpeg",
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Impossible d'envoyer l'image",
      );
    } finally {
      setIsUploading(false);
    }
  }, [disabled, isUploading, onSendImage]);

  return (
    <View
      className="border-t border-border bg-background"
      style={{ paddingBottom: bottomPadding }}
    >
      {replyingTo ? (
        <View
          accessibilityLiveRegion="polite"
          className="flex-row items-center gap-2 px-3 pt-2"
        >
          <View className="min-w-0 flex-1">
            <QuotedMessage
              reply={replyingTo}
              currentUserId={currentUserId}
              otherUsername={otherUsername}
            />
          </View>
          <Pressable
            onPress={onCancelReply}
            accessibilityRole="button"
            accessibilityLabel={`Annuler la réponse à ${replyingTo.sender_id === currentUserId ? "vous-même" : otherUsername}`}
            className="size-12 items-center justify-center rounded-full bg-muted"
          >
            <X size={15} color={colors.mutedForeground} />
          </Pressable>
        </View>
      ) : null}

      <View className="flex-row items-end gap-2 px-3 py-2">
        <Pressable
          onPress={handlePickImage}
          disabled={disabled || isUploading || !onSendImage}
          accessibilityRole="button"
          accessibilityLabel={
            isUploading ? "Envoi de l’image en cours" : "Joindre une image"
          }
          accessibilityHint="Ouvre la galerie photos"
          accessibilityState={{
            disabled: !!disabled || isUploading || !onSendImage,
            busy: isUploading,
          }}
          className={cn(
            "size-12 items-center justify-center rounded-full",
            (disabled || isUploading || !onSendImage) && "opacity-50",
          )}
        >
          {isUploading ? (
            <ActivityIndicator size="small" color={colors.mutedForeground} />
          ) : (
            <ImagePlus size={20} color={colors.mutedForeground} />
          )}
        </Pressable>

        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={setValue}
          placeholder="Votre message..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          maxLength={LIMITS.MAX_MESSAGE_LENGTH}
          editable={!disabled && !isUploading}
          accessibilityLabel={
            replyingTo
              ? `Message en réponse à ${replyingTo.sender_id === currentUserId ? "vous-même" : otherUsername}`
              : `Message à ${otherUsername}`
          }
          accessibilityHint={`Saisissez jusqu’à ${LIMITS.MAX_MESSAGE_LENGTH} caractères`}
          accessibilityState={{ disabled: isBusy }}
          className={cn(
            "max-h-28 min-h-9 flex-1 rounded-2xl border border-border bg-muted/30 px-3.5 py-2 text-sm text-foreground",
            (disabled || isUploading) && "opacity-50",
          )}
          style={{ paddingTop: 8, paddingBottom: 8 }}
        />

        <MotiView
          animate={{ scale: canSend ? 1 : 0.95 }}
          transition={spring.snappy}
        >
          <Pressable
            onPress={handleSend}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel={
              disabled
                ? replyingTo
                  ? "Envoi de la réponse en cours"
                  : "Envoi du message en cours"
                : replyingTo
                  ? "Envoyer la réponse"
                  : "Envoyer le message"
            }
            accessibilityHint={
              replyingTo ? `Envoie la réponse à ${otherUsername}` : undefined
            }
            accessibilityState={{
              disabled: !canSend,
              busy: !!disabled,
            }}
            className={cn(
              "size-12 items-center justify-center rounded-full bg-primary",
              !canSend && "opacity-50",
            )}
          >
            <Send size={16} color={colors.primaryForeground} />
          </Pressable>
        </MotiView>
      </View>
    </View>
  );
}
