type Props = {
  children: React.ReactElement | React.ReactElement[];
};

/**
 * Stripe's React Native provider cannot be bundled for the web. Web payments
 * are handled by the web app, so the Expo web shell only renders its children.
 */
export function AppStripeProvider({ children }: Props) {
  return children;
}
