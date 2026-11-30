import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { PLANS, planFor, type PlanName } from "./auth.js";
import { CsvConnector } from "./connectors/csv.js";
import { ShopifyConnector } from "./connectors/shopify.js";
import { SquareConnector } from "./connectors/square.js";
import { pool } from "./db.js";
import { DEMO_CSV } from "./sources.js";
import { parsePurchases, type PriceFinding, type Purchase } from "./savings.js";
import type { StockConnector } from "./types.js";

const DEMO_PURCHASES = fileURLToPath(new URL("../data/demo-purchases.csv", import.meta.url));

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

/** AI requests (assistant messages and price checks) used and allowed in the current calendar month. */
export async function usageFor(userId: string) {
  const plan = await planFor(userId);
  const { rows } = await pool.query(`select count(*)::int as used from usage_events where user_id = $1 and created_at >= date_trunc('month', now())`, [userId]);
  return { plan, used: rows[0].used as number, limit: PLANS[plan].requests };
}

export async function recordUsage(userId: string, kind: "chat" | "price_check") {
  await pool.query(`insert into usage_events (user_id, kind) values ($1, $2)`, [userId, kind]);
}

/** The account's order history. Until one is imported, a sample history is shown so the report isn't empty. */
export async function getPurchases(userId: string): Promise<{ purchases: Purchase[]; sample: boolean }> {
  const { rows } = await pool.query(
    `select to_char(date, 'YYYY-MM-DD') as date, vendor, sku, product, manufacturer, quantity, unit_price, location from purchases where user_id = $1 order by date`,
    [userId],
  );
  if (!rows.length) return { purchases: parsePurchases(await readFile(DEMO_PURCHASES, "utf8")), sample: true };
  return {
    sample: false,
    purchases: rows.map((r) => ({
      date: r.date,
      vendor: r.vendor,
      sku: r.sku,
      product: r.product,
      manufacturer: r.manufacturer ?? undefined,
      quantity: Number(r.quantity),
      unitPrice: Number(r.unit_price),
      location: r.location ?? undefined,
    })),
  };
}

/** Replaces the account's order history. Earlier price findings are cleared: they belonged to the old list. */
export async function replacePurchases(userId: string, purchases: Purchase[]) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(`delete from purchases where user_id = $1`, [userId]);
    await client.query(`delete from price_findings where user_id = $1`, [userId]);
    for (const p of purchases) {
      await client.query(
        `insert into purchases (user_id, date, vendor, sku, product, manufacturer, quantity, unit_price, location) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [userId, p.date, p.vendor, p.sku, p.product, p.manufacturer ?? null, p.quantity, p.unitPrice, p.location ?? null],
      );
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function getFindings(userId: string): Promise<Map<string, PriceFinding>> {
  const { rows } = await pool.query(`select product_key, finding from price_findings where user_id = $1`, [userId]);
  return new Map(rows.map((r) => [r.product_key as string, r.finding as PriceFinding]));
}

export async function saveFindings(userId: string, findings: Map<string, PriceFinding>) {
  for (const [key, finding] of findings) {
    await pool.query(
      `insert into price_findings (user_id, product_key, finding) values ($1, $2, $3)
       on conflict (user_id, product_key) do update set finding = excluded.finding, checked_at = now()`,
      [userId, key, JSON.stringify(finding)],
    );
  }
}

export async function getBudget(userId: string): Promise<number | null> {
  const { rows } = await pool.query(`select monthly_budget from account_settings where user_id = $1`, [userId]);
  return rows[0]?.monthly_budget != null ? Number(rows[0].monthly_budget) : null;
}

export async function setBudget(userId: string, budget: number | null) {
  await pool.query(
    `insert into account_settings (user_id, monthly_budget) values ($1, $2) on conflict (user_id) do update set monthly_budget = excluded.monthly_budget`,
    [userId, budget],
  );
}
