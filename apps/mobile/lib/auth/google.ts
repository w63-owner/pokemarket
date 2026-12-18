import { Platform } from "react-native";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import { env } from "@/lib/env";
import { supabase } from "@/lib/supabase";

export type GoogleSignInResult =
  | { status: "success" }
  | { status: "cancelled" }
  | { status: "error"; message: string };

let googleSignInConfigured = false;

function configureGoogleSignIn(): GoogleSignInResult | null {
  if (googleSignInConfigured) return null;

  if (!env.GOOGLE_WEB_CLIENT_ID) {
    return {
      status: "error",
      message:
        "Le Client ID Web Google n’est pas configuré dans l’application.",
    };
  }

  if (Platform.OS === "ios" && !env.GOOGLE_IOS_CLIENT_ID) {
    return {
      status: "error",
      message:
        "Le Client ID iOS Google n’est pas configuré dans l’application.",
    };
  }

  GoogleSignin.configure({
    webClientId: env.GOOGLE_WEB_CLIENT_ID,
    iosClientId: env.GOOGLE_IOS_CLIENT_ID,
    offlineAccess: false,
  });
  googleSignInConfigured = true;
  return null;
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  const configurationError = configureGoogleSignIn();
  if (configurationError) return configurationError;

  try {
    if (Platform.OS === "android") {
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
    }

    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      return { status: "cancelled" };
    }

    if (!response.data.idToken) {
      return {
        status: "error",
        message: "Google n’a pas renvoyé de jeton d’identité.",
      };
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: response.data.idToken,
    });

    return error
      ? { status: "error", message: error.message }
      : { status: "success" };
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.IN_PROGRESS) {
        return { status: "cancelled" };
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return {
          status: "error",
          message: "Google Play Services est indisponible ou obsolète.",
        };
      }
    }

    return {
      status: "error",
      message:
        error instanceof Error
          ? error.message
          : "Une erreur inattendue est survenue.",
    };
  }
}
