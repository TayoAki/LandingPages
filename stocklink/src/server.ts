import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { connectorsFromEnv, snapshot } from "./sources.js";
import type { Policy, StockConnector } from "./types.js";

const json = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });

export function createServer(connectors: StockConnector[], policy?: Policy) {
  const server = new McpServer({ name: "stocklink", version: "0.1.0" });

  server.registerTool(
    "list_locations",
    { description: "List every location (clinic, shop, warehouse) across all connected stock systems." },
    async () => json((await snapshot(connectors, policy)).locations),
  );

  server.registerTool(
    "get_stock",
    {
      description: "Current stock on hand per item per location, with par level, daily usage, expiry and unit cost where known.",
      inputSchema: {
        locationId: z.string().optional().describe("Only this location"),
        sku: z.string().optional().describe("Only this item"),
        lowOnly: z.boolean().optional().describe("Only items at or below their par level"),
      },
    },
    async ({ locationId, sku, lowOnly }) => {
      const { stock } = await snapshot(connectors, policy);
      return json(
        stock.filter(
          (l) =>
            (!locationId || l.locationId === locationId) &&
            (!sku || l.sku === sku) &&
            (!lowOnly || (l.parLevel !== undefined && l.onHand <= l.parLevel)),
        ),
      );
    },
  );

  server.registerTool(
    "plan_replenishment",
    {
      description:
        "Transfer-before-buy plan: for every item a location is short of, which other location can send it (surplus or stock about to expire unused), and what still has to be purchased. Read-only.",
    },
    async () => json((await snapshot(connectors, policy)).plan),
  );

  server.registerTool(
    "record_transfer",
    {
      description:
        "Record a stock move between two locations in the source system (Shopify or Square). Changes real inventory counts, so only call it after a person has approved the move. Both locations must belong to the same system.",
      inputSchema: {
        sku: z.string(),
        fromLocationId: z.string(),
        toLocationId: z.string(),
        quantity: z.number().int().positive(),
      },
    },
    async ({ sku, fromLocationId, toLocationId, quantity }) => {
      const { locations, stock } = await snapshot(connectors, policy);
      const from = stock.find((l) => l.sku === sku && l.locationId === fromLocationId);
      const to = locations.find((l) => l.id === toLocationId);
      const fail = (text: string) => ({ isError: true, content: [{ type: "text" as const, text }] });
      if (!from) return fail(`${fromLocationId} holds no stock of ${sku}.`);
      if (!to) return fail(`Unknown location ${toLocationId}.`);
      if (from.onHand < quantity) return fail(`${fromLocationId} only has ${from.onHand} of ${sku}.`);
      const fromSource = locations.find((l) => l.id === fromLocationId)?.source;
      if (fromSource !== to.source) return fail(`Can't record a move between ${fromSource} and ${to.source}: they are separate systems.`);
      const connector = connectors.find((c) => c.source === fromSource);
      if (!connector?.transfer) return fail(`The ${fromSource} source is read-only. Update the count there by hand.`);
      await connector.transfer({ from, toLocationId, quantity });
      return json({ recorded: true, sku, fromLocationId, toLocationId, quantity });
    },
  );

  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await createServer(connectorsFromEnv()).connect(new StdioServerTransport());
}
