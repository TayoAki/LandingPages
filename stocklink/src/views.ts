import type { Order } from "./assistant.js";
import { PLANS, type PlanName } from "./auth.js";
import type { Settings } from "./accounts.js";
import { esc, renderReply } from "./render.js";
import type { Location, Plan, StockLevel } from "./types.js";

export { esc, renderReply };
export const money = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD" });

const CSS = `
:root { --bg:#f6f7f9; --card:#fff; --text:#16202a; --muted:#66727f; --line:#e3e7ec; --accent:#0b7a6e; --on-accent:#fff; --warn:#b4480b; --warn-bg:#fdf0e6; --user:#e6f3f1; --series-1:#257de0; --series-2:#00b894; }
@media (prefers-color-scheme: dark) {
  :root { --bg:#10151a; --card:#182028; --text:#e8edf2; --muted:#93a0ad; --line:#28333e; --accent:#4fd1c0; --on-accent:#06201c; --warn:#ffa366; --warn-bg:#3a2415; --user:#16332f; --series-1:#338ced; --series-2:#00a888; }
}
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 system-ui, sans-serif; }
a { color:var(--accent); }
header.nav { display:flex; flex-wrap:wrap; gap:6px 18px; align-items:center; padding:12px 16px; background:var(--card); border-bottom:1px solid var(--line); }
header.nav .brand { font-weight:700; font-size:17px; color:var(--text); text-decoration:none; margin-right:auto; }
header.nav a { text-decoration:none; color:var(--muted); } header.nav a.on { color:var(--text); font-weight:600; }
main { max-width:1040px; margin:0 auto; padding:24px 16px 48px; }
main.narrow { max-width:440px; }
h1 { font-size:22px; margin:0 0 4px; } h2 { font-size:16px; margin:0 0 12px; }
.sub { color:var(--muted); margin:0 0 20px; } .muted { color:var(--muted); }
.card { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:16px; margin-bottom:20px; }
.tiles { display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; margin-bottom:20px; }
.tiles .card { margin:0; } .tile b { display:block; font-size:24px; } .tile span { color:var(--muted); font-size:13px; } .tile.good b { color:var(--accent); }
.scroll { overflow-x:auto; }
table { width:100%; border-collapse:collapse; white-space:nowrap; }
th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); vertical-align:top; }
th { color:var(--muted); font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; }
tr:last-child td { border-bottom:0; } td.wrap { white-space:normal; min-width:200px; } [data-order] td { white-space:normal; } [data-order] td.num { white-space:nowrap; }
.num { text-align:right; font-variant-numeric:tabular-nums; } .low { color:var(--warn); font-weight:600; }
.tag { font-size:12px; padding:2px 8px; border-radius:99px; background:var(--warn-bg); color:var(--warn); white-space:nowrap; }
.tag.plain { background:var(--line); color:var(--muted); }
label { display:block; font-weight:600; margin:14px 0 4px; }
input, textarea, select { width:100%; padding:10px; border:1px solid var(--line); border-radius:8px; background:var(--bg); color:var(--text); font:inherit; }
textarea { min-height:120px; font-family:ui-monospace, monospace; font-size:13px; }
button, .btn { display:inline-block; padding:10px 16px; border:0; border-radius:8px; background:var(--accent); color:var(--on-accent); font:inherit; font-weight:600; cursor:pointer; text-decoration:none; }
button.ghost { background:transparent; color:var(--muted); padding:0; font-weight:400; }
button:disabled { opacity:.5; cursor:default; }
.error { color:var(--warn); min-height:1.5em; margin:10px 0 0; }
.chat { display:flex; flex-direction:column; gap:12px; margin-bottom:16px; }
.msg { padding:12px 14px; border-radius:10px; border:1px solid var(--line); background:var(--card); max-width:760px; overflow-wrap:anywhere; }
.msg.user { background:var(--user); align-self:flex-end; } .msg:has([data-order]) { max-width:none; align-self:stretch; } .msg .card { margin:12px 0 0; } .msg p, .msg ul { margin:0 0 8px; } .msg > :last-child { margin-bottom:0; } .msg ul { padding-left:20px; }
.composer { display:flex; gap:8px; } .composer input { flex:1; }
.chips { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px; }
.chips button { background:var(--card); color:var(--text); border:1px solid var(--line); font-weight:400; }
.hero { text-align:center; padding:48px 0 32px; } .hero h1 { font-size:34px; line-height:1.2; margin-bottom:12px; } .hero p { color:var(--muted); font-size:17px; max-width:640px; margin:0 auto 24px; }
.grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:16px; } .grid .card { margin:0; }
.price { font-size:30px; font-weight:700; } ul.plain { padding-left:18px; margin:8px 0 16px; }
`;

export type Nav = "savings" | "assistant" | "stock" | "orders" | "spend" | "settings" | "billing";

export function layout(input: { title: string; body: string; user?: { email: string }; active?: Nav; narrow?: boolean; script?: string }) {
  const link = (id: Nav, href: string, label: string) => `<a href="${href}"${input.active === id ? ' class="on"' : ""}>${label}</a>`;
  const nav = input.user
    ? `${link("savings", "/app", "Savings")}${link("assistant", "/app/assistant", "Shop with AI")}${link("orders", "/app/orders", "Orders")}${link("spend", "/app/spend", "Spend")}${link("stock", "/app/stock", "Inventory")}${link("settings", "/app/settings", "Settings")}${link("billing", "/app/billing", "Billing")}<button class="ghost" id="signout">Sign out</button>`
    : `<a href="/sign-in">Sign in</a><a class="btn" href="/sign-up">Free price check</a>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(input.title)} · StockLink</title>
<style>${CSS}</style>
</head>
<body>
<header class="nav"><a class="brand" href="${input.user ? "/app" : "/"}">StockLink</a>${nav}</header>
<main${input.narrow ? ' class="narrow"' : ""}>${input.body}</main>
<script>
async function post(url, body) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || "Something went wrong. Try again.");
  return data;
}
document.getElementById("signout")?.addEventListener("click", async () => { await post("/api/auth/sign-out"); location.href = "/"; });
${input.script ?? ""}
</script>
</body>
</html>`;
}

export function landingPage() {
  return layout({
    title: "Lower your dental supply costs",
    body: `
<section class="hero">
  <h1>Lower your dental supply costs</h1>
  <p>Import your order history and our AI checks every product against prices across dental suppliers. See what you are overpaying on, switch to the better price or a cheaper equivalent, and order from one place.</p>
  <a class="btn" href="/sign-up">Get a free price check</a>
</section>
<section class="grid">
  <div class="card"><h2>1. See what you are overpaying on</h2><p class="muted">Paste an export of your past orders. You get a report of which products cost less elsewhere, with a link to each price we found.</p></div>
  <div class="card"><h2>2. Swap in cheaper equivalents</h2><p class="muted">For gloves, masks, pouches and other commodities, the AI suggests a lower-priced alternative and says what differs. Clinical products stay your call.</p></div>
  <div class="card"><h2>3. Order in one place</h2><p class="muted">Turn the savings into one order across suppliers, or ask the assistant for anything else you need. Nothing is bought until you approve it.</p></div>
  <div class="card"><h2>4. Control what you spend</h2><p class="muted">Spend by supplier, location and month against a monthly budget, so purchasing decisions rest on real numbers.</p></div>
  <div class="card"><h2>Use what you already own</h2><p class="muted">With several locations, StockLink checks whether another clinic has spare stock before you buy more, including stock that would otherwise expire.</p></div>
</section>
<h2 style="margin:36px 0 12px">Pricing</h2>
<section class="grid">
  <div class="card"><h2>${PLANS.free.name}</h2><div class="price">$0</div><ul class="plain"><li>${PLANS.free.requests} AI requests a month (each checks 5 products or answers one question)</li><li>Savings report and spend tracking</li><li>Inventory from a spreadsheet</li></ul><a class="btn" href="/sign-up">Start free</a></div>
  <div class="card"><h2>${PLANS.pro.name}</h2><div class="price">$${PLANS.pro.price}<span class="muted" style="font-size:15px;font-weight:400"> / month</span></div><ul class="plain"><li>${PLANS.pro.requests} AI requests a month</li><li>Live inventory from Shopify and Square</li><li>Everything in Free</li></ul><a class="btn" href="/sign-up">Start free, upgrade later</a></div>
</section>
<p class="muted" style="margin-top:24px;font-size:13px">StockLink compares publicly listed prices. It is not a supplier and does not negotiate contract pricing; prices behind a supplier login are not included.</p>`,
  });
}

export function authPage(mode: "sign-in" | "sign-up") {
  const signUp = mode === "sign-up";
  return layout({
    title: signUp ? "Create your account" : "Sign in",
    narrow: true,
    body: `
<h1>${signUp ? "Create your account" : "Sign in"}</h1>
<p class="sub">${signUp ? 'Already have one? <a href="/sign-in">Sign in</a>' : 'New here? <a href="/sign-up">Create an account</a>'}</p>
<form id="auth" class="card">
  ${signUp ? `<label for="name">Business name</label><input id="name" name="name" required autocomplete="organization">` : ""}
  <label for="email">Email</label><input id="email" name="email" type="email" required autocomplete="email">
  <label for="password">Password</label><input id="password" name="password" type="password" required minlength="10" autocomplete="${signUp ? "new-password" : "current-password"}">
  ${signUp ? `<p class="muted" style="margin:4px 0 0;font-size:13px">At least 10 characters.</p>` : ""}
  <p class="error" id="error" role="alert"></p>
  <button>${signUp ? "Create account" : "Sign in"}</button>
</form>`,
    script: `
document.getElementById("auth").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = Object.fromEntries(new FormData(event.target));
  const button = event.target.querySelector("button"); button.disabled = true;
  try { await post("/api/auth/${signUp ? "sign-up" : "sign-in"}/email", form); location.href = "/app"; }
  catch (error) { document.getElementById("error").textContent = error.message; button.disabled = false; }
});`,
  });
}

export function orderCard(order: { id: string; title: string; status: string; lines: Order["lines"] }) {
  const total = order.lines.reduce((sum, l) => sum + (l.source === "purchase" && l.unitPrice ? l.unitPrice * l.quantity : 0), 0);
  const unpriced = order.lines.filter((l) => l.source === "purchase" && !l.unitPrice).length;
  const where = (l: Order["lines"][number]) => {
    if (l.source === "transfer") return `Move from ${esc(l.fromLocation ?? "another location")}`;
    const name = esc(l.supplier ?? "Supplier to choose");
    return l.url && /^https?:\/\//.test(l.url) ? `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${name}</a>` : name;
  };
  return `<div class="card" data-order="${esc(order.id)}">
  <h2>${esc(order.title)} <span class="tag plain">${order.status === "approved" ? "Approved" : "Draft"}</span></h2>
  <div class="scroll"><table>
    <tr><th>Item</th><th class="num">Qty</th><th>Type</th><th>Where from</th><th class="num">Unit price</th></tr>
    ${order.lines
      .map(
        (l) => `<tr><td class="wrap">${esc(l.item)}${l.note ? `<br><span class="muted">${esc(l.note)}</span>` : ""}</td><td class="num">${l.quantity}</td>
      <td>${l.kind === "requested" ? "Requested" : `<span class="tag">${esc(l.kind)}${l.required ? "" : ", optional"}</span>`}</td>
      <td>${where(l)}</td><td class="num">${l.source === "transfer" ? "–" : l.unitPrice ? money(l.unitPrice) : `<span class="muted">not found</span>`}</td></tr>`,
      )
      .join("")}
  </table></div>
  <p><b>${money(total)}</b> to purchase${unpriced ? `, plus ${unpriced} item${unpriced > 1 ? "s" : ""} without a price` : ""}. <span class="muted">Prices are as found online; confirm on the supplier's page.</span></p>
  ${order.status === "approved" ? `<p class="muted">Approved. Use the supplier links to place the order.</p>` : `<button class="approve">Approve order</button>`}
</div>`;
}

const ORDER_SCRIPT = `
document.addEventListener("click", async (event) => {
  if (!event.target.matches(".approve")) return;
  const card = event.target.closest("[data-order]"); event.target.disabled = true;
  try { const data = await post("/api/orders/" + card.dataset.order + "/approve"); card.outerHTML = data.html; }
  catch (error) { event.target.disabled = false; alert(error.message); }
});`;

export function assistantPage(input: {
  user: { email: string };
  conversationId?: string;
  messages: { role: string; html: string }[];
  usage: { plan: PlanName; used: number; limit: number };
  ready: boolean;
}) {
  const examples = ["Find the best price on Level 3 masks, 50 per box", "I need 15 fire extinguishers for our three clinics", "What is running low, and what can we move instead of buying?", "What stock is about to expire?"];
  const left = Math.max(0, input.usage.limit - input.usage.used);
  return layout({
    title: "Assistant",
    user: input.user,
    active: "assistant",
    body: `
<h1>Shop with AI</h1>
<p class="sub">Tell it what you need, or ask about your inventory. ${left} of ${input.usage.limit} requests left this month${input.conversationId ? ` · <a href="/app/assistant">New conversation</a>` : ""}.</p>
${input.ready ? "" : `<p class="card">The assistant is not switched on yet: the server has no AI key configured.</p>`}
<div class="chat" id="chat">${input.messages.map((m) => `<div class="msg ${esc(m.role)}">${m.html}</div>`).join("")}</div>
${input.messages.length ? "" : `<div class="chips" id="chips">${examples.map((e) => `<button type="button">${esc(e)}</button>`).join("")}</div>`}
<form class="composer" id="composer">
  <input id="message" placeholder="What do you need?" aria-label="Message" required maxlength="2000" autocomplete="off">
  <button>Send</button>
</form>
<p class="error" id="error" role="alert"></p>`,
    script: `
let conversationId = ${JSON.stringify(input.conversationId ?? null)};
const chat = document.getElementById("chat"), field = document.getElementById("message"), error = document.getElementById("error");
function add(role, html) { const el = document.createElement("div"); el.className = "msg " + role; el.innerHTML = html; chat.append(el); el.scrollIntoView({ block: "end" }); return el; }
async function send(text) {
  const button = document.querySelector("#composer button"); button.disabled = true; error.textContent = "";
  document.getElementById("chips")?.remove();
  const mine = add("user", ""); mine.textContent = text;
  const waiting = add("assistant", '<span class="muted">Checking your stock and searching suppliers. This can take a minute…</span>');
  try {
    const data = await post("/api/chat", { conversationId, message: text });
    if (!conversationId) history.replaceState(null, "", "/app/assistant?c=" + data.conversationId);
    conversationId = data.conversationId; waiting.innerHTML = data.html;
  } catch (e) { waiting.remove(); mine.remove(); field.value = text; error.textContent = e.message; }
  button.disabled = false;
}
document.getElementById("composer").addEventListener("submit", (event) => { event.preventDefault(); const text = field.value.trim(); if (text) { field.value = ""; send(text); } });
document.getElementById("chips")?.addEventListener("click", (event) => { if (event.target.tagName === "BUTTON") send(event.target.textContent); });
${ORDER_SCRIPT}`,
  });
}

export function stockPage(input: { user: { email: string }; locations: Location[]; stock: StockLevel[]; plan: Plan; source: string }) {
  const { locations, stock, plan } = input;
  const place = (id: string) => esc(locations.find((l) => l.id === id)?.name ?? id);
  const skus = [...new Map(stock.map((l) => [l.sku, l.name])).entries()];
  const cell = (sku: string, locationId: string) => {
    const level = stock.find((l) => l.sku === sku && l.locationId === locationId);
    if (!level) return `<td class="num muted">–</td>`;
    const low = level.parLevel !== undefined && level.onHand <= level.parLevel;
    return `<td class="num${low ? " low" : ""}">${level.onHand}${level.parLevel !== undefined ? `<span class="muted"> / ${level.parLevel}</span>` : ""}</td>`;
  };
  return layout({
    title: "Stock",
    user: input.user,
    active: "stock",
    body: `
<h1>Inventory</h1>
<p class="sub">${locations.length} locations, ${skus.length} items${input.source === "demo" ? ` · showing demo data, <a href="/app/settings">connect your own</a>` : ""}.</p>
<div class="tiles">
  <div class="card tile good"><b>${money(plan.savedByTransfers)}</b><span>saved by moving stock instead of buying</span></div>
  <div class="card tile"><b>${money(plan.expiryRescued)}</b><span>of that was about to expire unused</span></div>
  <div class="card tile"><b>${money(plan.purchaseCost)}</b><span>still needs to be purchased</span></div>
</div>
<section class="card"><h2>1. Move these first</h2>
${
  plan.transfers.length === 0
    ? `<p class="muted">Nothing to move right now.</p>`
    : `<div class="scroll"><table><tr><th>Item</th><th class="num">Qty</th><th>From</th><th>To</th><th>Why</th><th class="num">Value</th></tr>
  ${plan.transfers.map((t) => `<tr><td>${esc(t.name)}</td><td class="num">${t.quantity}</td><td>${place(t.fromLocationId)}</td><td>${place(t.toLocationId)}</td><td>${t.reason === "expiring" ? `<span class="tag">expiring</span>` : "surplus"}</td><td class="num">${money(t.value)}</td></tr>`).join("")}
  </table></div>`
}</section>
<section class="card"><h2>2. Then buy what is still missing</h2>
${
  plan.purchases.length === 0
    ? `<p class="muted">Nothing to buy: transfers cover every shortage.</p>`
    : `<div class="scroll"><table><tr><th>Item</th><th class="num">Qty</th><th>For</th><th class="num">Cost</th></tr>
  ${plan.purchases.map((p) => `<tr><td>${esc(p.name)}</td><td class="num">${p.quantity}</td><td>${place(p.locationId)}</td><td class="num">${money(p.cost)}</td></tr>`).join("")}
  </table></div>`
}</section>
<section class="card"><h2>Stock on hand <span class="muted">(on hand / reorder point)</span></h2>
<div class="scroll"><table><tr><th>Item</th>${locations.map((l) => `<th class="num">${esc(l.name)}</th>`).join("")}</tr>
${skus.map(([sku, name]) => `<tr><td>${esc(name)}</td>${locations.map((l) => cell(sku, l.id)).join("")}</tr>`).join("")}
</table></div></section>`,
  });
}

export function ordersPage(input: { user: { email: string }; orders: Parameters<typeof orderCard>[0][] }) {
  return layout({
    title: "Orders",
    user: input.user,
    active: "orders",
    body: `<h1>Orders</h1><p class="sub">Drafts from your savings report and the assistant. Nothing is bought until you approve it.</p>
${input.orders.length ? input.orders.map(orderCard).join("") : `<p class="card muted">No orders yet. Create one from your <a href="/app">savings report</a> or ask the <a href="/app/assistant">assistant</a>.</p>`}`,
    script: ORDER_SCRIPT,
  });
}

export function settingsPage(input: { user: { email: string }; settings: Settings; plan: PlanName; saved: boolean; error?: string }) {
  const { settings, plan } = input;
  const option = (value: string, label: string, pro = false) =>
    `<option value="${value}"${settings.source === value ? " selected" : ""}${pro && plan !== "pro" ? " disabled" : ""}>${label}${pro && plan !== "pro" ? " (Pro)" : ""}</option>`;
  return layout({
    title: "Settings",
    user: input.user,
    active: "settings",
    body: `
<h1>Settings</h1><p class="sub">Signed in as ${esc(input.user.email)}.</p>
${input.saved ? `<p class="card">Saved.</p>` : ""}${input.error ? `<p class="card error">${esc(input.error)}</p>` : ""}
<form class="card" method="post" action="/app/settings">
  <h2>Where your stock counts live</h2>
  <label for="source">Stock source</label>
  <select id="source" name="source">${option("demo", "Demo data (three dental clinics)")}${option("csv", "Spreadsheet (CSV)")}${option("shopify", "Shopify", true)}${option("square", "Square", true)}</select>
  <div data-for="csv"><label for="csv">Paste your stock sheet</label>
    <textarea id="csv" name="csv" placeholder="location,sku,name,on_hand,par_level,target_level,daily_usage,expires_at,unit_cost">${esc(settings.csv ?? "")}</textarea>
    <p class="muted" style="font-size:13px;margin:4px 0 0">One row per item per location. The first four columns are required.</p></div>
  <div data-for="shopify"><label for="shopifyShop">Shop address</label><input id="shopifyShop" name="shopifyShop" placeholder="my-shop.myshopify.com" value="${esc(settings.secrets.shopifyShop ?? "")}">
    <label for="shopifyToken">Admin API access token</label><input id="shopifyToken" name="shopifyToken" type="password" autocomplete="off" placeholder="${settings.secrets.shopifyToken ? "Saved. Leave blank to keep it." : ""}"></div>
  <div data-for="square"><label for="squareToken">Square access token</label><input id="squareToken" name="squareToken" type="password" autocomplete="off" placeholder="${settings.secrets.squareToken ? "Saved. Leave blank to keep it." : ""}"></div>
  <p style="margin:16px 0 0"><button>Save</button></p>
</form>`,
    script: `
const source = document.getElementById("source");
const show = () => document.querySelectorAll("[data-for]").forEach((el) => { el.hidden = el.dataset.for !== source.value; });
source.addEventListener("change", show); show();`,
  });
}

export function billingPage(input: { user: { email: string }; usage: { plan: PlanName; used: number; limit: number }; enabled: boolean }) {
  const { usage } = input;
  const action = !input.enabled
    ? `<p class="muted">Paid plans are not switched on yet.</p>`
    : usage.plan === "pro"
      ? `<button id="portal">Manage subscription</button>`
      : `<button id="upgrade">Upgrade to Pro, $${PLANS.pro.price} a month</button>`;
  return layout({
    title: "Billing",
    user: input.user,
    active: "billing",
    body: `
<h1>Billing</h1><p class="sub">You are on the ${PLANS[usage.plan].name} plan.</p>
<div class="card"><h2>This month</h2><p><b>${usage.used}</b> of ${usage.limit} AI requests used.</p>
<p class="muted">Each price check of 5 products and each assistant message is one request. Pro includes ${PLANS.pro.requests} requests a month and live stock from Shopify and Square.</p>
${action}<p class="error" id="error" role="alert"></p></div>`,
    script: `
async function go(url, body) { try { const data = await post(url, body); location.href = data.url; } catch (e) { document.getElementById("error").textContent = e.message; } }
document.getElementById("upgrade")?.addEventListener("click", () => go("/api/auth/subscription/upgrade", { plan: "pro", successUrl: "/app/billing", cancelUrl: "/app/billing" }));
document.getElementById("portal")?.addEventListener("click", () => go("/api/auth/subscription/billing-portal", { returnUrl: "/app/billing" }));`,
  });
}
