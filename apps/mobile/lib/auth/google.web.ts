export type GoogleSignInResult =
  | { status: "success"; needsProfileCompletion: boolean }
  | { status: "cancelled" }
  | { status: "error"; message: string };

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  return {
    status: "error",
    message:
      "La connexion Google mobile est disponible dans l’application iOS ou Android.",
  };
}

export async function signOutFromGoogle(): Promise<void> {
  // The web preview never creates a native Google Sign-In session.
}
