import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { PLANS, planFor, type PlanName } from "./auth.js";
import { CsvConnector } from "./connectors/csv.js";
import { ShopifyConnector } from "./connectors/shopify.js";
import { SquareConnector } from "./connectors/square.js";
import { pool } from "./db.js";
import { DEMO_CSV } from "./sources.js";
import type { StockConnector } from "./types.js";

export type SourceName = "demo" | "csv" | "shopify" | "square";
/** Live store connections are the paid feature; demo data and spreadsheets are free. */
export const PRO_SOURCES: SourceName[] = ["shopify", "square"];

type Secrets = { shopifyShop?: string; shopifyToken?: string; squareToken?: string };
export type Settings = { source: SourceName; csv: string | null; secrets: Secrets };

// Store tokens are encrypted at rest with a key derived from the app secret.
const key = () => createHash("sha256").update(`stocklink:${process.env.BETTER_AUTH_SECRET}`).digest();

function encrypt(value: Secrets) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

function decrypt(stored: string | null): Secrets {
  if (!stored) return {};
  const raw = Buffer.from(stored, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
}

export async function getSettings(userId: string): Promise<Settings> {
  const { rows } = await pool.query(`select source, csv, secrets from account_settings where user_id = $1`, [userId]);
  const row = rows[0];
  return row ? { source: row.source, csv: row.csv, secrets: decrypt(row.secrets) } : { source: "demo", csv: null, secrets: {} };
}

export async function saveSettings(userId: string, settings: Settings) {
  await pool.query(
    `insert into account_settings (user_id, source, csv, secrets) values ($1, $2, $3, $4)
     on conflict (user_id) do update set source = excluded.source, csv = excluded.csv, secrets = excluded.secrets`,
    [userId, settings.source, settings.csv, encrypt(settings.secrets)],
  );
}

/** The stock systems this account reads from. Falls back to the demo data until one is set up. */
export async function connectorsFor(userId: string, plan: PlanName): Promise<StockConnector[]> {
  const { source, csv, secrets } = await getSettings(userId);
  const demo = () => [new CsvConnector({ path: DEMO_CSV }, "demo")];
  if (PRO_SOURCES.includes(source) && plan !== "pro") return demo(); // subscription lapsed
  if (source === "csv" && csv) return [new CsvConnector({ text: csv })];
  if (source === "shopify" && secrets.shopifyShop && secrets.shopifyToken) {
    return [new ShopifyConnector({ shop: secrets.shopifyShop, accessToken: secrets.shopifyToken })];
  }
  if (source === "square" && secrets.squareToken) return [new SquareConnector({ accessToken: secrets.squareToken })];
  return demo();
}

/** Assistant requests used and allowed in the current calendar month. */
export async function usageFor(userId: string) {
  const plan = await planFor(userId);
  const { rows } = await pool.query(
    `select count(*)::int as used from messages where user_id = $1 and role = 'user' and created_at >= date_trunc('month', now())`,
    [userId],
  );
  return { plan, used: rows[0].used as number, limit: PLANS[plan].requests };
}
