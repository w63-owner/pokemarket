import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { queryKeys, registerSchema } from "@deckdealr/shared";
import type { z } from "zod";
import { BadgeCheck } from "lucide-react-native";

import { Button, FormScrollView, Input, Label, Text } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/use-auth";
import { updateMyProfile } from "@/lib/api/profile";
import { queryClient } from "@/lib/query/client";
import { useThemeColor } from "@/lib/theme-colors";

const usernameSchema = registerSchema.pick({ username: true });
type FormValues = z.infer<typeof usernameSchema>;

function suggestUsername(email?: string): string {
  const localPart = email?.split("@")[0] ?? "";
  const suggestion = localPart
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "")
    .slice(0, 30);

  return suggestion.length >= 3 ? suggestion : "";
}

export default function CompleteProfileScreen() {
  const { user, loading: authLoading } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const primary = useThemeColor("primary");
  const initialUsername = useMemo(
    () => suggestUsername(user?.email),
    [user?.email],
  );
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    resolver: zodResolver(usernameSchema),
    mode: "onChange",
    defaultValues: { username: initialUsername },
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/(auth)/login");
    }
  }, [authLoading, user]);

  useEffect(() => {
    reset({ username: initialUsername });
  }, [initialUsername, reset]);

  const onSubmit = handleSubmit(async ({ username }) => {
    setSubmitting(true);
    try {
      const profile = await updateMyProfile({ username });
      queryClient.setQueryData(queryKeys.profile.me(), profile);
      toast.success(
        "Bienvenue sur TheDeckDealr",
        `Ton pseudo est @${username}.`,
      );
      router.replace("/(tabs)");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Impossible d’enregistrer ce pseudo.";
      setError("username", { message });
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <FormScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <View className="w-full gap-6">
          <View className="items-center gap-4">
            <View className="rounded-full bg-primary/10 p-5">
              <BadgeCheck size={44} color={primary} strokeWidth={1.8} />
            </View>
            <View className="gap-2">
              <Text variant="h1" className="text-center">
                Une dernière étape
              </Text>
              <Text variant="muted" className="text-center">
                Choisis le pseudo public que les autres collectionneurs verront
                sur tes annonces et dans leurs messages.
              </Text>
            </View>
          </View>

          <View className="gap-2">
            <Label>Pseudo</Label>
            <Controller
              control={control}
              name="username"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username-new"
                  maxLength={30}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (isValid && !submitting) void onSubmit();
                  }}
                  placeholder="pikachu_master"
                  error={!!errors.username}
                  accessibilityLabel="Pseudo public"
                  accessibilityHint="Saisis entre 3 et 30 caractères"
                />
              )}
            />
            {errors.username ? (
              <Text
                variant="caption"
                className="text-destructive"
                accessibilityLiveRegion="polite"
              >
                {errors.username.message}
              </Text>
            ) : (
              <Text variant="caption" className="text-muted-foreground">
                3 à 30 caractères : lettres, chiffres, tirets ou underscores.
              </Text>
            )}
          </View>

          <Button
            size="lg"
            onPress={onSubmit}
            loading={submitting}
            disabled={!isValid || authLoading || !user}
          >
            Continuer
          </Button>
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
