import { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@deckdealr/shared";
import type { z } from "zod";
import { Fingerprint } from "lucide-react-native";
import {
  Button,
  FormScrollView,
  Input,
  Label,
  SmartBackButton,
  Text,
} from "@/components/ui";
import { toast } from "@/components/ui/toast";
import {
  AuthMethodSeparator,
  GoogleAuthButton,
} from "@/components/auth/google-auth-button";
import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { supabase } from "@/lib/supabase";
import {
  getBiometryCapability,
  isBiometryEnabled,
  unlockWithBiometry,
} from "@/lib/biometry";
import {
  getSafeReturnTo,
  registerHref,
  type ReturnToParam,
} from "@/lib/routes/return-to";
import { useThemeColor } from "@/lib/theme-colors";

type FormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const { returnTo: returnToParam } = useLocalSearchParams<{
    returnTo?: ReturnToParam;
  }>();
  const returnTo = getSafeReturnTo(returnToParam);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState("Biométrie");
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const foreground = useThemeColor("foreground");
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([isBiometryEnabled(), getBiometryCapability()]).then(
      ([enabled, capability]) => {
        if (cancelled) return;
        setBiometricLabel(capability.label);
        setBiometricAvailable(
          enabled && capability.hasHardware && capability.isEnrolled,
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const handleBiometricUnlock = async () => {
    setBiometricBusy(true);
    const result = await unlockWithBiometry();
    setBiometricBusy(false);
    if (result.ok) {
      router.replace(returnTo as never);
      return;
    }
    if (result.reason === "biometry-failed") {
      // User cancelled the system prompt — silent.
      return;
    }
    if (result.reason === "refresh-failed") {
      toast.error("Reconnexion requise", result.message);
      setBiometricAvailable(false);
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setSubmitting(false);
    if (error) {
      toast.error("Connexion échouée", error.message);
      setSubmitError(`Connexion échouée. ${error.message}`);
      emailRef.current?.focus();
      return;
    }
    router.replace(returnTo as never);
  });

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <FormScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <View className="mb-4">
          <SmartBackButton fallbackHref="/" />
        </View>

        <View className="flex-1 justify-center gap-6">
          <View className="gap-2">
            <BrandWordmark />
            <Text variant="h1">Bon retour</Text>
            <Text variant="muted">Connecte-toi à ton compte TheDeckDealr.</Text>
          </View>

          <GoogleAuthButton
            mode="login"
            returnTo={returnTo}
            loading={googleSubmitting}
            disabled={submitting}
            onLoadingChange={setGoogleSubmitting}
          />

          <AuthMethodSeparator />

          <View className="gap-4">
            <View className="gap-2">
              <Label id="login-email-label">Email</Label>
              <Controller
                control={control}
                name="email"
                render={({ field: { value, onChange, onBlur } }) => (
                  <Input
                    ref={emailRef}
                    inputId="login-email"
                    labelledBy="login-email-label"
                    label="Email"
                    errorMessage={errors.email?.message}
                    aria-required
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    placeholder="vous@exemple.com"
                    error={!!errors.email}
                    returnKeyType="next"
                    blurOnSubmit={false}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                )}
              />
            </View>

            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Label id="login-password-label">Mot de passe</Label>
                <Link href="/(auth)/forgot-password" asChild>
                  <Pressable hitSlop={8}>
                    <Text className="text-sm text-primary">Oublié ?</Text>
                  </Pressable>
                </Link>
              </View>
              <Controller
                control={control}
                name="password"
                render={({ field: { value, onChange, onBlur } }) => (
                  <Input
                    ref={passwordRef}
                    inputId="login-password"
                    labelledBy="login-password-label"
                    label="Mot de passe"
                    errorMessage={errors.password?.message}
                    aria-required
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="current-password"
                    textContentType="password"
                    placeholder="••••••••"
                    error={!!errors.password}
                    returnKeyType="done"
                    onSubmitEditing={onSubmit}
                  />
                )}
              />
            </View>
          </View>

          {submitError ? (
            <Text
              className="text-sm text-destructive"
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
            >
              {submitError}
            </Text>
          ) : null}

          <Button
            onPress={onSubmit}
            loading={submitting}
            disabled={googleSubmitting}
          >
            Se connecter
          </Button>

          {biometricAvailable ? (
            <Pressable
              onPress={handleBiometricUnlock}
              disabled={biometricBusy}
              className="flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3 active:opacity-80"
            >
              <Fingerprint size={18} color={foreground} />
              <Text className="font-semibold">
                Se connecter avec {biometricLabel}
              </Text>
            </Pressable>
          ) : null}

          <View className="flex-row items-center justify-center gap-1">
            <Text variant="muted">Pas encore de compte ?</Text>
            <Link href={registerHref(returnTo)} asChild>
              <Pressable hitSlop={4}>
                <Text className="font-semibold text-primary">
                  S&apos;inscrire
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
