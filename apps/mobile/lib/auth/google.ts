import { Platform } from "react-native";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";

import { env } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { needsProfileCompletion } from "@/lib/auth/profile-completion";

export type GoogleSignInResult =
  | { status: "success"; needsProfileCompletion: boolean }
  | { status: "cancelled" }
  | { status: "error"; message: string };

let googleSignInConfigured = false;

function configureGoogleSignIn(): GoogleSignInResult | null {
  if (googleSignInConfigured) return null;

  if (!env.GOOGLE_WEB_CLIENT_ID) {
    return {
      status: "error",
      message: "La connexion Google est indisponible sur cette version.",
    };
  }

  if (Platform.OS === "ios" && !env.GOOGLE_IOS_CLIENT_ID) {
    return {
      status: "error",
      message: "La connexion Google est indisponible sur cette version.",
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
        message:
          "Google n’a pas pu confirmer ton identité. Réessaie dans un instant.",
      };
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: response.data.idToken,
    });

    if (error) {
      const normalizedMessage = error.message.toLowerCase();
      const isNetworkError =
        normalizedMessage.includes("network") ||
        normalizedMessage.includes("fetch");

      return {
        status: "error",
        message: isNetworkError
          ? "Vérifie ta connexion internet puis réessaie."
          : "Impossible de finaliser la connexion avec Google. Réessaie dans un instant.",
      };
    }

    return {
      status: "success",
      needsProfileCompletion: await needsProfileCompletion(data.user.id),
    };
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
        error instanceof TypeError
          ? "Vérifie ta connexion internet puis réessaie."
          : "Une erreur inattendue est survenue. Réessaie dans un instant.",
    };
  }
}

export async function signOutFromGoogle(): Promise<void> {
  const configurationError = configureGoogleSignIn();
  if (configurationError) return;

  try {
    await GoogleSignin.signOut();
  } catch {
    // Google may have no active native session (for example after password
    // authentication). App logout must still complete in that case.
  }
}
