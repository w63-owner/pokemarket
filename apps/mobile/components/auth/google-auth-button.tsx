import { View } from "react-native";
import { router } from "expo-router";
import Svg, { Path } from "react-native-svg";

import { Button, Separator, Text } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { signInWithGoogle } from "@/lib/auth/google";
import { getSafeReturnTo } from "@/lib/routes/return-to";

type GoogleAuthButtonProps = {
  mode: "login" | "register";
  returnTo: string;
  loading: boolean;
  disabled?: boolean;
  onLoadingChange: (loading: boolean) => void;
};

function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path
        fill="#4285F4"
        d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.38a4.6 4.6 0 0 1-2 3.02v2.55h3.24c1.9-1.75 2.98-4.33 2.98-7.42Z"
      />
      <Path
        fill="#34A853"
        d="M12 22c2.7 0 4.98-.9 6.63-2.43l-3.24-2.55c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.63A10 10 0 0 0 12 22Z"
      />
      <Path
        fill="#FBBC05"
        d="M6.39 13.85a6.02 6.02 0 0 1 0-3.7V7.52H3.04a10 10 0 0 0 0 8.96l3.35-2.63Z"
      />
      <Path
        fill="#EA4335"
        d="M12 6.02c1.47 0 2.79.5 3.82 1.49l2.88-2.88A9.65 9.65 0 0 0 12 2a10 10 0 0 0-8.96 5.52l3.35 2.63C7.18 7.78 9.39 6.02 12 6.02Z"
      />
    </Svg>
  );
}

export function GoogleAuthButton({
  mode,
  returnTo,
  loading,
  disabled,
  onLoadingChange,
}: GoogleAuthButtonProps) {
  async function handlePress() {
    onLoadingChange(true);
    const result = await signInWithGoogle();

    if (result.status === "success") {
      onLoadingChange(false);
      const destination = getSafeReturnTo(returnTo);
      router.replace(
        result.needsProfileCompletion
          ? {
              pathname: "/(auth)/complete-profile",
              params: { returnTo: destination },
            }
          : (destination as never),
      );
      return;
    }

    onLoadingChange(false);
    if (result.status === "error") {
      toast.error("Connexion Google échouée", result.message);
    }
  }

  return (
    <Button
      variant="outline"
      onPress={handlePress}
      loading={loading}
      disabled={disabled}
      leftIcon={<GoogleIcon />}
      accessibilityLabel={
        mode === "login" ? "Se connecter avec Google" : "S’inscrire avec Google"
      }
    >
      {mode === "login" ? "Se connecter avec Google" : "S’inscrire avec Google"}
    </Button>
  );
}

export function AuthMethodSeparator() {
  return (
    <View
      className="flex-row items-center gap-3"
      accessible
      accessibilityLabel="ou"
    >
      <Separator className="flex-1" />
      <Text variant="caption" className="uppercase">
        ou
      </Text>
      <Separator className="flex-1" />
    </View>
  );
}
