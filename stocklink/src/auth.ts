import { stripe } from "@better-auth/stripe";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import Stripe from "stripe";
import { pool } from "./db.js";

/** Monthly assistant requests per plan. Tune once the real cost per request is measured. */
export const PLANS = {
  free: { name: "Free", price: 0, requests: Number(process.env.FREE_REQUESTS ?? 10) },
  pro: { name: "Pro", price: Number(process.env.PRO_PRICE_USD ?? 99), requests: Number(process.env.PRO_REQUESTS ?? 200) },
} as const;
export type PlanName = keyof typeof PLANS;

/** Billing switches on only when all three Stripe settings are present. */
export const billingEnabled = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_PRO_PRICE_ID);

// Railway provides the public hostname; BETTER_AUTH_URL overrides it (custom domain, local dev).
export const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${process.env.PORT ?? 3210}`);

if (!process.env.BETTER_AUTH_SECRET) throw new Error("Set BETTER_AUTH_SECRET to a long random string.");

const options = {
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  plugins: billingEnabled
    ? [
        stripe({
          stripeClient: new Stripe(process.env.STRIPE_SECRET_KEY!),
          stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
          createCustomerOnSignUp: true,
          subscription: { enabled: true, plans: [{ name: "pro", priceId: process.env.STRIPE_PRO_PRICE_ID! }] },
        }),
      ]
    : [],
};

export const auth = betterAuth(options);

export async function migrateAuthTables() {
  const { runMigrations } = await getMigrations(options);
  await runMigrations();
}

export async function planFor(userId: string): Promise<PlanName> {
  if (!billingEnabled) return "free";
  const { rows } = await pool.query(
    `select 1 from subscription where "referenceId" = $1 and plan = 'pro' and status in ('active', 'trialing') limit 1`,
    [userId],
  );
  return rows.length ? "pro" : "free";
}
