import { z } from "zod";

// Coerce empty strings to undefined so optional fields don't trip on blank
// `EXPO_PUBLIC_FOO=` lines in `.env` (Zod treats "" as defined).
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const envSchema = z.object({
  API_URL: z.string().url(),
  WEB_APP_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(20),
  GOOGLE_WEB_CLIENT_ID: z.preprocess(
    emptyToUndefined,
    z.string().endsWith(".apps.googleusercontent.com").optional(),
  ),
  GOOGLE_IOS_CLIENT_ID: z.preprocess(
    emptyToUndefined,
    z.string().endsWith(".apps.googleusercontent.com").optional(),
  ),
  STRIPE_PUBLISHABLE_KEY: z
    .string()
    .regex(/^pk_(?:test|live)_[A-Za-z0-9]+$/, "Invalid Stripe publishable key"),
  SENTRY_DSN: z.preprocess(emptyToUndefined, z.string().url().optional()),
});

const parsed = envSchema.safeParse({
  API_URL: process.env.EXPO_PUBLIC_API_URL,
  WEB_APP_URL: process.env.EXPO_PUBLIC_WEB_APP_URL,
  SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  STRIPE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
});

if (!parsed.success) {
  if (__DEV__) {
    console.error(
      "[env] Missing or invalid Expo public env vars:",
      parsed.error.flatten().fieldErrors,
    );
  }
  throw new Error(
    "Invalid mobile env. Copy .env.example to .env and fill required keys.",
  );
}

export const env = parsed.data;
