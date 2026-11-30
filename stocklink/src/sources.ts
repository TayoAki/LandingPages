import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CsvConnector } from "./connectors/csv.js";
import { ShopifyConnector } from "./connectors/shopify.js";
import { SquareConnector } from "./connectors/square.js";
import { applyPolicy, planReplenishment } from "./engine.js";
import type { Location, Policy, StockConnector, StockLevel } from "./types.js";

export const DEMO_CSV = fileURLToPath(new URL("../data/demo-dental.csv", import.meta.url));

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} to use this stock source.`);
  return value;
}

/**
 * Builds the connectors named in STOCK_SOURCES (comma separated: demo, csv, shopify, square).
 * With nothing set it serves the bundled dental demo data.
 */
export function connectorsFromEnv(): StockConnector[] {
  const names = (process.env.STOCK_SOURCES ?? "demo").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return names.map((name) => {
    switch (name) {
      case "demo":
        return new CsvConnector({ path: DEMO_CSV }, "demo");
      case "csv":
        return new CsvConnector({ path: required("STOCK_CSV_PATH") });
      case "shopify":
        return new ShopifyConnector({
          shop: required("SHOPIFY_SHOP"),
          accessToken: required("SHOPIFY_ACCESS_TOKEN"),
          apiVersion: process.env.SHOPIFY_API_VERSION,
        });
      case "square":
        return new SquareConnector({
          accessToken: required("SQUARE_ACCESS_TOKEN"),
          sandbox: process.env.SQUARE_SANDBOX === "true",
          apiVersion: process.env.SQUARE_API_VERSION,
        });
      default:
        throw new Error(`Unknown stock source "${name}". Use demo, csv, shopify or square.`);
    }
  });
}

/** Everything the tools and the dashboard need, read fresh from every source. */
export async function snapshot(connectors: StockConnector[], policy?: Policy) {
  policy ??= process.env.STOCK_POLICY_PATH ? JSON.parse(await readFile(process.env.STOCK_POLICY_PATH, "utf8")) : {};
  const locations: Location[] = (await Promise.all(connectors.map((c) => c.listLocations()))).flat();
  const stock: StockLevel[] = applyPolicy((await Promise.all(connectors.map((c) => c.getStock()))).flat(), policy);
  return { locations, stock, plan: planReplenishment(stock) };
}
