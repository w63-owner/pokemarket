import { StripeProvider } from "@stripe/stripe-react-native";

import { env } from "@/lib/env";

type Props = {
  children: React.ReactElement | React.ReactElement[];
};

export function AppStripeProvider({ children }: Props) {
  return (
    <StripeProvider
      publishableKey={env.STRIPE_PUBLISHABLE_KEY}
      merchantIdentifier="merchant.app.pokemarket"
    >
      {children}
    </StripeProvider>
  );
}
