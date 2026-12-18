import type { ConfigContext, ExpoConfig } from "expo/config";

const GOOGLE_CLIENT_ID_SUFFIX = ".apps.googleusercontent.com";

function getIosUrlScheme(clientId: string): string {
  if (!clientId.endsWith(GOOGLE_CLIENT_ID_SUFFIX)) {
    throw new Error(
      "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID must end with .apps.googleusercontent.com",
    );
  }

  const identifier = clientId.slice(0, -GOOGLE_CLIENT_ID_SUFFIX.length);
  return `com.googleusercontent.apps.${identifier}`;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const plugins = [...(config.plugins ?? [])];

  if (iosClientId) {
    plugins.push([
      "@react-native-google-signin/google-signin",
      { iosUrlScheme: getIosUrlScheme(iosClientId) },
    ]);
  }

  return {
    ...config,
    name: config.name ?? "TheDeckDealr",
    slug: config.slug ?? "pokemarket",
    plugins,
  };
};
