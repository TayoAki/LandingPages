import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer as createHttpServer } from "node:http";
import { createServer } from "./server.js";
import { connectorsFromEnv } from "./sources.js";
import type { Location, Plan, StockLevel } from "./types.js";

// The dashboard is an MCP client: it gets everything it shows through the same tools an AI agent would use.
const client = new Client({ name: "stocklink-dashboard", version: "0.1.0" });
const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
await createServer(connectorsFromEnv()).connect(serverSide);
await client.connect(clientSide);

async function tool<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as { type: string; text: string }[])[0]?.text ?? "";
  if (result.isError) throw new Error(text);
  return JSON.parse(text) as T;
}

const esc = (value: unknown) => String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const money = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD" });

async function page() {
  const [locations, stock, plan] = await Promise.all([
    tool<Location[]>("list_locations"),
    tool<StockLevel[]>("get_stock"),
    tool<Plan>("plan_replenishment"),
  ]);
  const place = (id: string) => esc(locations.find((l) => l.id === id)?.name ?? id);
  const skus = [...new Map(stock.map((l) => [l.sku, l.name])).entries()];
  const cell = (sku: string, locationId: string) => {
    const level = stock.find((l) => l.sku === sku && l.locationId === locationId);
    if (!level) return `<td class="num muted">–</td>`;
    const low = level.parLevel !== undefined && level.onHand <= level.parLevel;
    return `<td class="num${low ? " low" : ""}">${level.onHand}${level.parLevel !== undefined ? `<span class="muted"> / ${level.parLevel}</span>` : ""}</td>`;
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>StockLink</title>
<style>
  :root { --bg:#f6f7f9; --card:#fff; --text:#16202a; --muted:#66727f; --line:#e3e7ec; --accent:#0b7a6e; --warn:#b4480b; --warn-bg:#fdf0e6; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#10151a; --card:#182028; --text:#e8edf2; --muted:#93a0ad; --line:#28333e; --accent:#4fd1c0; --warn:#ffa366; --warn-bg:#3a2415; }
  }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 system-ui, sans-serif; }
  main { max-width:1040px; margin:0 auto; padding:24px 16px 48px; }
  h1 { font-size:22px; margin:0; } h2 { font-size:16px; margin:0 0 12px; }
  .sub { color:var(--muted); margin:4px 0 20px; }
  .tiles { display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; margin-bottom:20px; }
  .tile, section { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:16px; }
  .tile b { display:block; font-size:24px; } .tile span { color:var(--muted); font-size:13px; }
  .tile.good b { color:var(--accent); }
  section { margin-bottom:20px; } .scroll { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; white-space:nowrap; }
  th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); }
  th { color:var(--muted); font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; }
  tr:last-child td { border-bottom:0; }
  .num { text-align:right; font-variant-numeric:tabular-nums; }
  .muted { color:var(--muted); } .low { color:var(--warn); font-weight:600; }
  .tag { font-size:12px; padding:2px 8px; border-radius:99px; background:var(--warn-bg); color:var(--warn); }
  .empty { color:var(--muted); margin:0; }
</style>
</head>
<body>
<main>
  <h1>StockLink</h1>
  <p class="sub">Move stock between your locations before you buy more. ${locations.length} locations, ${skus.length} items.</p>

  <div class="tiles">
    <div class="tile good"><b>${money(plan.savedByTransfers)}</b><span>saved by moving stock instead of buying</span></div>
    <div class="tile"><b>${money(plan.expiryRescued)}</b><span>of that was about to expire unused</span></div>
    <div class="tile"><b>${money(plan.purchaseCost)}</b><span>still needs to be purchased</span></div>
  </div>

  <section>
    <h2>1. Move these first</h2>
    ${
      plan.transfers.length === 0
        ? `<p class="empty">Nothing to move right now.</p>`
        : `<div class="scroll"><table>
      <tr><th>Item</th><th class="num">Qty</th><th>From</th><th>To</th><th>Why</th><th class="num">Value</th></tr>
      ${plan.transfers
        .map(
          (t) =>
            `<tr><td>${esc(t.name)}</td><td class="num">${t.quantity}</td><td>${place(t.fromLocationId)}</td><td>${place(t.toLocationId)}</td><td>${t.reason === "expiring" ? `<span class="tag">expiring</span>` : "surplus"}</td><td class="num">${money(t.value)}</td></tr>`,
        )
        .join("")}
    </table></div>`
    }
  </section>

  <section>
    <h2>2. Then buy what is still missing</h2>
    ${
      plan.purchases.length === 0
        ? `<p class="empty">Nothing to buy: transfers cover every shortage.</p>`
        : `<div class="scroll"><table>
      <tr><th>Item</th><th class="num">Qty</th><th>For</th><th class="num">Cost</th></tr>
      ${plan.purchases.map((p) => `<tr><td>${esc(p.name)}</td><td class="num">${p.quantity}</td><td>${place(p.locationId)}</td><td class="num">${money(p.cost)}</td></tr>`).join("")}
    </table></div>`
    }
  </section>

  <section>
    <h2>Stock on hand <span class="muted">(on hand / reorder point)</span></h2>
    <div class="scroll"><table>
      <tr><th>Item</th>${locations.map((l) => `<th class="num">${esc(l.name)}</th>`).join("")}</tr>
      ${skus.map(([sku, name]) => `<tr><td>${esc(name)}</td>${locations.map((l) => cell(sku, l.id)).join("")}</tr>`).join("")}
    </table></div>
  </section>
</main>
</body>
</html>`;
}

const port = Number(process.env.PORT ?? 3210);
createHttpServer(async (_request, response) => {
  try {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(await page());
  } catch (error) {
    console.error(error);
    response.writeHead(500, { "Content-Type": "text/plain" }).end("Could not read stock. Check the server log.");
  }
}).listen(port, () => console.log(`StockLink dashboard: http://localhost:${port}`));
