export type BiometryCapability = {
  hasHardware: boolean;
  isEnrolled: boolean;
  label: string;
};

export async function getBiometryCapability(): Promise<BiometryCapability> {
  return { hasHardware: false, isEnrolled: false, label: "Biométrie" };
}

export async function isBiometryEnabled(): Promise<boolean> {
  return false;
}

export async function enableBiometryForCurrentSession(): Promise<{
  ok: boolean;
  reason?: string;
}> {
  return {
    ok: false,
    reason: "La biométrie est disponible dans l’application mobile.",
  };
}

export async function disableBiometry(): Promise<void> {
  // No biometric session is persisted by the web preview.
}

export type UnlockResult =
  | { ok: true; userId: string }
  | {
      ok: false;
      reason: "no-session" | "biometry-failed" | "refresh-failed";
      message?: string;
    };

export async function unlockWithBiometry(): Promise<UnlockResult> {
  return { ok: false, reason: "no-session" };
}
