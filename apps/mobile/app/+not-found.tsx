import { useEffect } from "react";
import { View } from "react-native";
import { usePathname, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Compass, Undo2 } from "lucide-react-native";

import { Button, Text } from "@/components/ui";
import { useThemeColor } from "@/lib/theme-colors";

// Until `expo-dev-client` is included in the native build, the dev-launcher
// intent (`deckdealr://expo-development-client/?url=...`) is delivered to
// the JS layer instead of being intercepted natively. Expo Router then
// treats `/expo-development-client` as an unmatched route. Bounce it back
// to the root so `app/index.tsx` can take over the cold-start routing.
const isDevLauncherPath = (path: string) =>
  path === "/expo-development-client" ||
  path.startsWith("/expo-development-client/") ||
  path.startsWith("/expo-development-client?");

export default function NotFoundScreen() {
  const pathname = usePathname();
  const isDevLauncher = isDevLauncherPath(pathname);
  const muted = useThemeColor("mutedForeground");
  const primaryForeground = useThemeColor("primaryForeground");
  const canGoBack = router.canGoBack();

  useEffect(() => {
    if (isDevLauncher) {
      router.replace("/");
    }
  }, [isDevLauncher]);

  if (isDevLauncher) {
    return null;
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center px-6">
        <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-muted">
          <Compass size={36} color={muted} strokeWidth={1.7} />
        </View>
        <Text variant="h2" className="text-center">
          Cette page est introuvable
        </Text>
        <Text variant="muted" className="mt-3 text-center text-base">
          Le lien a peut-être expiré ou la page a été déplacée. Vous pouvez
          reprendre votre navigation sans perdre votre session.
        </Text>
        <Text
          accessibilityLabel={`Adresse demandée : ${pathname}`}
          className="mt-3 text-center text-xs text-muted-foreground"
          numberOfLines={2}
        >
          {pathname}
        </Text>

        <View className="mt-8 w-full max-w-sm gap-3">
          <Button
            leftIcon={<Compass size={19} color={primaryForeground} />}
            onPress={() => router.replace("/(tabs)")}
            size="lg"
          >
            Explorer les cartes
          </Button>
          {canGoBack ? (
            <Button
              leftIcon={<Undo2 size={19} color={muted} />}
              onPress={() => router.back()}
              size="lg"
              variant="outline"
            >
              Revenir à la page précédente
            </Button>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
