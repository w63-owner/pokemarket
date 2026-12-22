import { useEffect } from "react";
import { router, useSegments } from "expo-router";

import { useAuth } from "@/hooks/use-auth";
import { useMyProfile } from "@/hooks/use-profile";
import { isGeneratedProfileUsername } from "@/lib/auth/profile-completion";

export function ProfileCompletionGuard() {
  const segments = useSegments();
  const { user, loading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useMyProfile();

  useEffect(() => {
    if (authLoading || profileLoading || !user || !profile) return;
    if (profile.id !== user.id) return;

    const isCompletionScreen =
      segments[0] === "(auth)" && segments.at(1) === "complete-profile";
    const needsCompletion = isGeneratedProfileUsername(
      profile.username,
      user.id,
    );

    if (needsCompletion && !isCompletionScreen) {
      router.replace("/(auth)/complete-profile");
    } else if (!needsCompletion && isCompletionScreen) {
      router.replace("/(tabs)");
    }
  }, [authLoading, profile, profileLoading, segments, user]);

  return null;
}
