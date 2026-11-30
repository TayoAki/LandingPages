import type { PlanName } from "./auth.js";
import { esc } from "./render.js";
import type { ProductLine, SavingsReport } from "./savings.js";
import { layout, money } from "./views.js";

const CHART_CSS = `<style>
.bars { display:grid; gap:10px; }
.bar-row { display:grid; grid-template-columns:minmax(90px, 30%) minmax(0, 1fr); gap:10px; align-items:center; font-size:14px; }
.bar-row .name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.track { display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px; min-width:0; }
.bar { height:14px; min-width:2px; max-width:100%; border-radius:0 4px 4px 0; background:var(--series-1); flex:none; }
.bar.best { background:var(--series-2); }
.bar-value { font-variant-numeric:tabular-nums; white-space:nowrap; }
.legend { display:flex; flex-wrap:wrap; gap:6px 16px; font-size:13px; color:var(--muted); margin:0 0 12px; }
.legend i { display:inline-block; width:10px; height:10px; border-radius:2px; background:var(--series-1); margin-right:6px; }
.legend i.best { background:var(--series-2); }
.hero-num { font-size:44px; font-weight:700; line-height:1.1; color:var(--accent); }
.pair { display:grid; gap:4px; }
.actions { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin:0 0 20px; }
button.secondary { background:var(--card); color:var(--text); border:1px solid var(--line); }
.up { color:var(--warn); } .saving { color:var(--accent); font-weight:600; }
details summary { cursor:pointer; font-weight:600; }
.progress { height:14px; border-radius:7px; background:var(--line); overflow:hidden; }
.progress > div { height:100%; background:var(--series-1); }
.progress.over > div { background:var(--warn); }
</style>`;

/** One horizontal bar with its value written beside it, so the number never depends on colour or hover. */
function bar(value: number, max: number, cls = "", label = money(value)) {
  const width = max > 0 ? Math.max(0.5, (value / max) * 62) : 0;
  return `<div class="track" title="${esc(label)}"><div class="bar ${cls}" style="width:${width.toFixed(1)}%"></div><span class="bar-value">${esc(label)}</span></div>`;
}

function offer(o: { vendor: string; price: number; url?: string } | undefined) {
  if (!o) return "";
  const vendor = o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.vendor)}</a>` : esc(o.vendor);
  return `${money(o.price)} <span class="muted">at</span> ${vendor}`;
}

function bestCell(line: ProductLine) {
  if (!line.checked) return `<span class="muted">Not checked yet</span>`;
  const same = line.finding?.sameProduct;
  if (same && same.price < line.paid) return offer(same);
  return `<span class="muted">${esc(line.finding?.note ?? "No lower price found")}</span>`;
}

function substituteCell(line: ProductLine) {
  const sub = line.finding?.substitute;
  if (!sub || line.substituteSaving <= 0) return `<span class="muted">–</span>`;
  return `${esc(sub.name)}<br>${offer(sub)}<br><span class="muted">${esc(sub.why)}</span>`;
}

export function savingsPage(input: {
  user: { email: string };
  report: SavingsReport;
  sample: boolean;
  usage: { plan: PlanName; used: number; limit: number };
  ready: boolean;
  notice?: string;
  error?: string;
  csv?: string;
}) {
  const { report } = input;
  const unchecked = report.lines.length - report.checkedCount;
  const afterBest = report.checkedSpend - report.saving;
  const percent = report.checkedSpend > 0 ? Math.round((report.saving / report.checkedSpend) * 100) : 0;
  const top = report.lines.filter((l) => l.saving > 0).sort((a, b) => b.saving - a.saving).slice(0, 3);
  const left = Math.max(0, input.usage.limit - input.usage.used);

  const summary =
    report.checkedCount === 0
      ? `<div class="card"><h2>No prices checked yet</h2><p class="muted">You spend about <b>${money(report.annualSpend)}</b> a year across ${report.lines.length} products. Run a price check to see which ones cost less elsewhere.</p></div>`
      : `<div class="tiles">
  <div class="card"><h2>Estimated yearly savings</h2>
    <div class="hero-num">${money(report.saving)}</div>
    <p class="muted" style="margin:6px 0 0">${percent}% of the ${money(report.checkedSpend)} you spend on the ${report.checkedCount} product${report.checkedCount === 1 ? "" : "s"} checked, buying the same products at the best prices found.${
      report.maxSaving > report.saving ? ` Up to <b>${money(report.maxSaving)}</b> if you also accept the suggested substitutes.` : ""
    }</p></div>
  <div class="card"><h2>Yearly spend on checked products</h2>
    <div class="bars">
      <div class="bar-row"><span class="name">What you pay now</span>${bar(report.checkedSpend, report.checkedSpend)}</div>
      <div class="bar-row"><span class="name">At best prices found</span>${bar(afterBest, report.checkedSpend, "best")}</div>
    </div></div>
</div>`;

  const topCards = top.length
    ? `<section class="card"><h2>Where you would save the most</h2>
<p class="legend"><span><i></i>What you pay now, per year</span><span><i class="best"></i>At the best price found</span></p>
<div class="bars">${top
        .map(
          (l) => `<div class="bar-row"><span class="name" title="${esc(l.product)}">${esc(l.product)}</span>
  <div class="pair">${bar(l.annualSpend, top[0].annualSpend > 0 ? Math.max(...top.map((t) => t.annualSpend)) : 0)}${bar(l.annualSpend - l.saving, Math.max(...top.map((t) => t.annualSpend)), "best", `${money(l.annualSpend - l.saving)} (save ${money(l.saving)})`)}</div></div>`,
        )
        .join("")}</div></section>`
    : "";

  return layout({
    title: "Savings",
    user: input.user,
    active: "savings",
    body: `${CHART_CSS}
<h1>Savings report</h1>
<p class="sub">${report.lines.length} products from the last ${report.periodDays} days of orders, scaled to a year.</p>
${input.sample ? `<p class="card">This is <b>sample order history</b> so you can see how the report works. Import your own below to check your real prices.</p>` : ""}
${input.notice ? `<p class="card">${esc(input.notice)}</p>` : ""}${input.error ? `<p class="card error">${esc(input.error)}</p>` : ""}
${summary}
<div class="actions">
  ${
    unchecked > 0
      ? `<button id="check"${input.ready && left > 0 ? "" : " disabled"}>Check prices for ${Math.min(5, unchecked)} more product${Math.min(5, unchecked) === 1 ? "" : "s"}</button>`
      : `<span class="muted">Every product has been checked.</span>`
  }
  ${report.saving > 0 ? `<button id="order" class="secondary">Create an order at these prices</button>` : ""}
  <span class="muted">${left} of ${input.usage.limit} AI requests left this month.${input.ready ? "" : " The AI is not switched on yet."}</span>
</div>
<p class="error" id="error" role="alert"></p>
${topCards}
<section class="card"><h2>Your products</h2>
<div class="scroll"><table>
  <tr><th>Product</th><th class="num">You pay</th><th class="num">Price change</th><th>Best price found</th><th class="num">Yearly saving</th><th>Cheaper substitute</th></tr>
  ${report.lines
    .map(
      (l) => `<tr><td class="wrap">${esc(l.product)}<br><span class="muted">${esc(l.vendor)}${l.sku ? ` · ${esc(l.sku)}` : ""} · ${Math.round(l.annualQuantity)} a year</span></td>
  <td class="num">${money(l.paid)}</td>
  <td class="num${l.priceChange > 0.005 ? " up" : ""}">${Math.abs(l.priceChange) < 0.005 ? "–" : `${l.priceChange > 0 ? "+" : ""}${(l.priceChange * 100).toFixed(1)}%`}</td>
  <td class="wrap">${bestCell(l)}</td>
  <td class="num${l.saving > 0 ? " saving" : ""}">${l.saving > 0 ? money(l.saving) : "–"}</td>
  <td class="wrap">${substituteCell(l)}</td></tr>`,
    )
    .join("")}
</table></div>
<p class="muted" style="font-size:13px;margin:12px 0 0">Prices are publicly listed prices found by an AI web search, with a link to each. Confirm the price and pack size on the supplier's page before ordering. Prices behind a supplier login are not included.</p>
</section>
<section class="card"><details${input.error ? " open" : ""}><summary>Import your order history</summary>
<form method="post" action="/app/purchases">
  <label for="csv">Paste a CSV export of past orders</label>
  <textarea id="csv" name="csv" required placeholder="date,vendor,sku,product,manufacturer,quantity,unit_price,location">${esc(input.csv ?? "")}</textarea>
  <p class="muted" style="font-size:13px;margin:4px 0 12px">Required columns: date, vendor, product, quantity, unit_price. Optional: sku, manufacturer, location. Importing replaces the current history and clears earlier price checks.</p>
  <button>Import</button>
</form></details></section>`,
    script: `
const error = document.getElementById("error");
document.getElementById("check")?.addEventListener("click", async (event) => {
  const button = event.target; button.disabled = true; button.textContent = "Searching supplier prices. This can take a few minutes…"; error.textContent = "";
  try { await post("/api/price-check"); location.href = "/app"; }
  catch (e) { error.textContent = e.message; button.disabled = false; button.textContent = "Try again"; }
});
document.getElementById("order")?.addEventListener("click", async (event) => {
  event.target.disabled = true;
  try { await post("/api/savings/order"); location.href = "/app/orders"; }
  catch (e) { error.textContent = e.message; event.target.disabled = false; }
});`,
  });
}

export function spendPage(input: { user: { email: string }; report: SavingsReport; sample: boolean; budget: number | null; thisMonth: number; saved: boolean }) {
  const { report, budget, thisMonth } = input;
  const list = (rows: { name: string; spend: number }[]) =>
    rows.length
      ? `<div class="bars">${rows.map((r) => `<div class="bar-row"><span class="name" title="${esc(r.name)}">${esc(r.name)}</span>${bar(r.spend, rows[0].spend)}</div>`).join("")}</div>`
      : `<p class="muted">No data yet.</p>`;
  const months = report.byMonth.slice(-12);
  const maxMonth = Math.max(0, ...months.map((m) => m.spend));
  const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
  const used = budget ? Math.min(100, (thisMonth / budget) * 100) : 0;

  return layout({
    title: "Spend",
    user: input.user,
    active: "spend",
    body: `${CHART_CSS}
<h1>Spend</h1>
<p class="sub">From your order history: ${money(report.annualSpend)} a year at current prices.</p>
${input.sample ? `<p class="card">This is <b>sample order history</b>. Import your own on the <a href="/app">Savings</a> page.</p>` : ""}${input.saved ? `<p class="card">Budget saved.</p>` : ""}
<section class="card"><h2>This month against budget</h2>
  ${
    budget
      ? `<p><b>${money(thisMonth)}</b> of ${money(budget)} spent${thisMonth > budget ? ` · <span class="up">${money(thisMonth - budget)} over budget</span>` : ` · ${money(budget - thisMonth)} left`}</p>
  <div class="progress${thisMonth > budget ? " over" : ""}" role="img" aria-label="${Math.round((thisMonth / budget) * 100)}% of budget used"><div style="width:${used.toFixed(0)}%"></div></div>`
      : `<p class="muted">${money(thisMonth)} spent this month. Set a monthly budget to track against it.</p>`
  }
  <form method="post" action="/app/spend/budget" style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin-top:14px">
    <div><label for="budget" style="margin-top:0">Monthly supply budget (USD)</label><input id="budget" name="budget" type="number" min="0" step="1" value="${budget ?? ""}" style="width:200px"></div>
    <button class="secondary">Save budget</button>
  </form>
</section>
<div class="grid">
  <section class="card"><h2>By supplier</h2>${list(report.byVendor)}</section>
  <section class="card"><h2>By location</h2>${list(report.byLocation)}</section>
</div>
<section class="card" style="margin-top:20px"><h2>By month</h2>
  ${months.length ? `<div class="bars">${months.map((m) => `<div class="bar-row"><span class="name">${monthName(m.month)}</span>${bar(m.spend, maxMonth)}</div>`).join("")}</div>` : `<p class="muted">No data yet.</p>`}
</section>
<section class="card"><h2>By product</h2>
<div class="scroll"><table><tr><th>Product</th><th>Supplier</th><th class="num">Units a year</th><th class="num">Yearly spend</th></tr>
${report.lines.map((l) => `<tr><td class="wrap">${esc(l.product)}</td><td>${esc(l.vendor)}</td><td class="num">${Math.round(l.annualQuantity)}</td><td class="num">${money(l.annualSpend)}</td></tr>`).join("")}
</table></div></section>`,
  });
}
