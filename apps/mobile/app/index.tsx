import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ONBOARDING_DONE_KEY } from "./onboarding";

export default function Index() {
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(ONBOARDING_DONE_KEY)
      .then((value) => {
        if (active) setOnboardingDone(value === "1");
      })
      .catch(() => {
        if (active) setOnboardingDone(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (onboardingDone === null) {
    return (
      <SafeAreaView
        accessible
        accessibilityLabel="Ouverture de TheDeckDealr"
        accessibilityRole="progressbar"
        accessibilityState={{ busy: true }}
        className="flex-1 bg-background"
      />
    );
  }

  return onboardingDone ? (
    <Redirect href="/(tabs)" />
  ) : (
    <Redirect href="/onboarding" />
  );
}
