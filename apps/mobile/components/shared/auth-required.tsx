import { router } from "expo-router";
import { loginHref } from "@/lib/routes/return-to";
import { EmptyState } from "./empty-state";

type Props = {
  icon: React.ReactNode;
  title: string;
  description: string;
  returnTo?: string;
};

export function AuthRequired({
  icon,
  title,
  description,
  returnTo = "/(tabs)",
}: Props) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={{
        label: "Se connecter",
        onPress: () => router.push(loginHref(returnTo)),
      }}
    />
  );
}
