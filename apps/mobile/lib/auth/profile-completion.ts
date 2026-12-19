import { supabase } from "@/lib/supabase";

const GENERATED_USERNAME_PREFIX = "user_";

export function isGeneratedProfileUsername(
  username: string,
  userId: string,
): boolean {
  return username === `${GENERATED_USERNAME_PREFIX}${userId.slice(0, 8)}`;
}

export async function needsProfileCompletion(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .single();

  if (error || !data) {
    // Keep the user in a recoverable completion flow when the profile check
    // cannot be performed. The screen can still retry once connectivity
    // returns instead of silently exposing a generated public identity.
    return true;
  }

  return isGeneratedProfileUsername(data.username, userId);
}
