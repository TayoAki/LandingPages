import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { CsvConnector, parseCsv } from "../src/connectors/csv.js";
import { ShopifyConnector } from "../src/connectors/shopify.js";
import { SquareConnector } from "../src/connectors/square.js";
import { applyPolicy, planReplenishment } from "../src/engine.js";
import { createServer } from "../src/server.js";
import type { Plan, StockLevel } from "../src/types.js";
import { renderReply } from "../src/render.js";
import { buildReport, parsePurchases, productKey } from "../src/savings.js";

const NOW = new Date("2026-11-30T12:00:00Z");
const level = (locationId: string, onHand: number, extra: Partial<StockLevel> = {}): StockLevel => ({
  locationId,
  sku: "GLV",
  name: "Gloves",
  onHand,
  parLevel: 10,
  targetLevel: 20,
  unitCost: 5,
  ...extra,
});

test("covers a shortage from another location's surplus before buying", () => {
  const plan = planReplenishment([level("a", 4), level("b", 30)], NOW);
  // a needs 16; b can give 10 without dropping below its own target of 20.
  expect(plan.transfers).toMatchObject([{ fromLocationId: "b", toLocationId: "a", quantity: 10, reason: "surplus" }]);
  expect(plan.purchases).toMatchObject([{ locationId: "a", quantity: 6, cost: 30 }]);
  expect(plan.savedByTransfers).toBe(50);
});

test("buys everything when no location has stock to spare", () => {
  const plan = planReplenishment([level("a", 4), level("b", 15)], NOW);
  expect(plan.transfers).toEqual([]);
  expect(plan.purchases).toMatchObject([{ quantity: 16 }]);
});

test("moves stock that would expire unused, even below the donor's target", () => {
  const plan = planReplenishment(
    [
      level("a", 2, { dailyUsage: 1 }),
      // 18 on hand, uses 0.1/day, expires in 50 days: only 5 will be used, 13 would be wasted.
      level("b", 18, { dailyUsage: 0.1, expiresAt: "2027-01-19" }),
    ],
    NOW,
  );
  // b keeps its par level of 10, so it can give 8.
  expect(plan.transfers).toMatchObject([{ fromLocationId: "b", quantity: 8, reason: "expiring" }]);
  expect(plan.expiryRescued).toBe(40);
});

test("does not send expiring stock to a location that can't use it in time", () => {
  const plan = planReplenishment(
    [level("a", 2, { dailyUsage: 0.1 }), level("b", 40, { dailyUsage: 0.1, expiresAt: "2026-12-10" })],
    NOW,
  );
  // 10 days × 0.1/day = 1 unit usable at a, which already holds 2.
  expect(plan.transfers).toEqual([]);
});

test("policy fills in par levels the source system doesn't have", () => {
  const stock = applyPolicy([level("a", 4, { parLevel: undefined, targetLevel: undefined })], {
    defaultParLevel: 3,
    items: { GLV: { parLevel: 6 }, "GLV@a": { targetLevel: 9 } },
  });
  expect(stock[0]).toMatchObject({ parLevel: 6, targetLevel: 9 });
});

test("CSV parser handles quoted commas", () => {
  expect(parseCsv('a,b\n"x, y","say ""hi"""\n')).toEqual([
    ["a", "b"],
    ["x, y", 'say "hi"'],
  ]);
});

function fakeFetch(handler: (url: string, body: any) => unknown) {
  const calls: { url: string; body: any }[] = [];
  const fn = (async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(init.body as string) : undefined;
    calls.push({ url, body });
    return new Response(JSON.stringify(handler(url, body)), { status: 200 });
  }) as unknown as typeof fetch;
  return { fn, calls };
}

test("Shopify connector maps inventory levels and records a transfer as two adjustments", async () => {
  const { fn, calls } = fakeFetch((_url, body) =>
    body.query.includes("inventoryAdjustQuantities")
      ? { data: { inventoryAdjustQuantities: { userErrors: [] } } }
      : {
          data: {
            inventoryItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  id: "gid://shopify/InventoryItem/1",
                  sku: "TEE-M",
                  unitCost: { amount: "7.50" },
                  variant: { displayName: "Tee - M" },
                  inventoryLevels: {
                    nodes: [
                      { location: { id: "gid://shopify/Location/1" }, quantities: [{ name: "available", quantity: 12 }] },
                      { location: { id: "gid://shopify/Location/2" }, quantities: [{ name: "available", quantity: 0 }] },
                    ],
                  },
                },
              ],
            },
          },
        },
  );
  const shopify = new ShopifyConnector({ shop: "x.myshopify.com", accessToken: "t" }, fn);
  const stock = await shopify.getStock();
  expect(stock).toHaveLength(2);
  expect(stock[0]).toMatchObject({ locationId: "shopify:gid://shopify/Location/1", sku: "TEE-M", onHand: 12, unitCost: 7.5 });

  await shopify.transfer({ from: stock[0], toLocationId: stock[1].locationId, quantity: 5 });
  expect(calls.at(-1)!.body.variables.input.changes).toEqual([
    { inventoryItemId: "gid://shopify/InventoryItem/1", locationId: "gid://shopify/Location/1", delta: -5 },
    { inventoryItemId: "gid://shopify/InventoryItem/1", locationId: "gid://shopify/Location/2", delta: 5 },
  ]);
});

test("Square connector joins counts to catalog names and uses the alert threshold as par level", async () => {
  const { fn, calls } = fakeFetch((url) => {
    if (url.endsWith("/v2/inventory/counts/batch-retrieve"))
      return { counts: [{ catalog_object_id: "V1", location_id: "L1", quantity: "3", state: "IN_STOCK" }] };
    if (url.endsWith("/v2/catalog/batch-retrieve"))
      return {
        objects: [
          {
            id: "V1",
            item_variation_data: {
              name: "Large",
              sku: "MUG-L",
              item_id: "I1",
              location_overrides: [{ location_id: "L1", inventory_alert_threshold: 5 }],
            },
          },
        ],
        related_objects: [{ id: "I1", item_data: { name: "Mug" } }],
      };
    return {};
  });
  const square = new SquareConnector({ accessToken: "t", sandbox: true }, fn);
  const stock = await square.getStock();
  expect(stock).toEqual([{ locationId: "square:L1", sku: "MUG-L", name: "Mug – Large", onHand: 3, parLevel: 5, sourceItemId: "V1" }]);

  await square.transfer({ from: stock[0], toLocationId: "square:L2", quantity: 2 });
  expect(calls.at(-1)!.url).toBe("https://connect.squareupsandbox.com/v2/inventory/changes/batch-create");
  expect(calls.at(-1)!.body.changes[0].transfer).toMatchObject({ from_location_id: "L1", to_location_id: "L2", catalog_object_id: "V1", quantity: "2" });
});

test("MCP server serves the demo dental group end to end", async () => {
  const demo = new CsvConnector({ path: fileURLToPath(new URL("../data/demo-dental.csv", import.meta.url)) }, "demo");
  const client = new Client({ name: "test", version: "0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await createServer([demo]).connect(b);
  await client.connect(a);

  expect((await client.listTools()).tools.map((t) => t.name).sort()).toEqual(["get_stock", "list_locations", "plan_replenishment", "record_transfer"]);

  const text = (result: any) => result.content[0].text as string;
  const low = JSON.parse(text(await client.callTool({ name: "get_stock", arguments: { locationId: "demo:downtown-dental", lowOnly: true } })));
  expect(low.map((l: StockLevel) => l.sku).sort()).toEqual(["BIB-2PLY-500", "CMP-A2-4G", "GLV-NIT-M"]);

  const plan: Plan = JSON.parse(text(await client.callTool({ name: "plan_replenishment", arguments: {} })));
  expect(plan.transfers).toContainEqual(
    expect.objectContaining({ sku: "GLV-NIT-M", fromLocationId: "demo:riverside-dental", toLocationId: "demo:downtown-dental", quantity: 20 }),
  );
  expect(plan.savedByTransfers).toBeGreaterThan(0);

  // The spreadsheet source is read-only, so a write is refused rather than silently dropped.
  const refused = await client.callTool({
    name: "record_transfer",
    arguments: { sku: "GLV-NIT-M", fromLocationId: "demo:riverside-dental", toLocationId: "demo:downtown-dental", quantity: 20 },
  });
  expect(refused.isError).toBe(true);
});

test("assistant replies render as safe HTML, with a list directly under a heading line", () => {
  const html = renderReply("**Required**\n- Signs <b>\n- [Tags](https://example.com/t)\n\nSee [bad](javascript:alert(1))");
  expect(html).toBe(
    '<p><b>Required</b></p><ul><li>Signs &lt;b&gt;</li><li><a href="https://example.com/t" target="_blank" rel="noopener noreferrer">Tags</a></li></ul><p>See [bad](javascript:alert(1))</p>',
  );
});

test("savings report: yearly saving uses the latest price paid and ignores offers that aren't cheaper", () => {
  const purchases = parsePurchases(
    [
      "date,vendor,sku,product,quantity,unit_price,location",
      "2026-06-03,Acme,G1,Gloves,10,$10.00,North",
      "2026-11-01,Acme,G1,Gloves,10,12.00,South",
      "2026-11-01,Acme,M1,Masks,5,8.00,North",
    ].join("\n"),
  );
  const findings = new Map([
    [productKey({ vendor: "Acme", sku: "G1", product: "Gloves" }), { sameProduct: { vendor: "Other", price: 9 }, substitute: { name: "Generic", vendor: "Other", price: 6, why: "same spec" } }],
    [productKey({ vendor: "Acme", sku: "M1", product: "Masks" }), { sameProduct: { vendor: "Other", price: 9.5 } }],
  ]);
  // 180 days of history, so quantities are scaled by 365/180.
  const report = buildReport(purchases, findings, new Date("2026-11-30T00:00:00Z"));
  const scale = 365 / 180;
  const gloves = report.lines.find((l) => l.sku === "G1")!;
  expect(gloves.paid).toBe(12);
  expect(gloves.priceChange).toBeCloseTo(0.2);
  expect(gloves.saving).toBeCloseTo(3 * 20 * scale, 1);
  expect(gloves.substituteSaving).toBeCloseTo(6 * 20 * scale, 1);
  expect(report.lines.find((l) => l.sku === "M1")!.saving).toBe(0); // the offer found costs more
  expect(report.saving).toBeCloseTo(gloves.saving);
  expect(report.maxSaving).toBeCloseTo(gloves.substituteSaving);
  expect(report.byLocation).toEqual([
    { name: "North", spend: 140 },
    { name: "South", spend: 120 },
  ]);
});

test("order history import names the missing column or the bad row", () => {
  expect(() => parsePurchases("date,vendor,product,quantity\n2026-01-01,A,B,1")).toThrow(/unit_price/);
  expect(() => parsePurchases("date,vendor,product,quantity,unit_price\nnot-a-date,A,B,1,2")).toThrow(/Row 2/);
});
