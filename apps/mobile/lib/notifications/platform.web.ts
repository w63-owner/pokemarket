export type RegisterPushResult = {
  ok: false;
  reason: "unsupported";
  message: string;
};

export async function registerPushToken(): Promise<RegisterPushResult> {
  return {
    ok: false,
    reason: "unsupported",
    message: "Les notifications push sont désactivées dans l’aperçu web.",
  };
}

export async function unregisterPushToken(): Promise<void> {
  // The web preview never registers an Expo push token.
}

export function setupNotificationListeners(): () => void {
  return () => {};
}

export async function handleIncomingUrl(_url: string): Promise<void> {
  // Expo Router handles browser URLs directly in the web preview.
}
