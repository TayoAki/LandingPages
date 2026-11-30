import { beforeAll, describe, expect, test } from "vitest";
import type { AssistantResult } from "../src/assistant.js";

// Needs a Postgres to run against: TEST_DATABASE_URL=postgres://… npm test
const url = process.env.TEST_DATABASE_URL;
const ORIGIN = "http://localhost:3999";

describe.skipIf(!url)("app", () => {
  let app: ReturnType<typeof import("../src/app.js").createApp>;
  let pool: typeof import("../src/db.js").pool;
  let reply: AssistantResult;
  const seen: { history: unknown[]; sources: string[] }[] = [];
  const priced: string[][] = [];

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.BETTER_AUTH_SECRET = "test-secret-test-secret-test-secret";
    process.env.BETTER_AUTH_URL = ORIGIN;
    process.env.FREE_REQUESTS = "2";
    ({ pool } = await import("../src/db.js"));
    await pool.query(`drop schema public cascade; create schema public;`);
    const auth = await import("../src/auth.js");
    await auth.migrateAuthTables();
    await (await import("../src/db.js")).migrateAppTables();
    const { createApp } = await import("../src/app.js");
    app = createApp({
      assistantReady: true,
      priceCheck: async (lines) => {
        priced.push(lines.map((l) => l.product));
        return new Map(lines.map((l) => [l.key, l.product === "Gloves" ? { sameProduct: { vendor: "Other Supply", price: 9, url: "https://example.com/gloves" } } : { note: "No lower price found" }]));
      },
      assistant: async ({ history, connectors }) => {
        seen.push({ history, sources: connectors.map((c) => c.source) });
        return reply;
      },
    });
  });

  const json = (path: string, body: unknown, cookie = "", origin = ORIGIN) =>
    app.request(path, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, Cookie: cookie }, body: JSON.stringify(body) });

  async function signUp(email: string) {
    const response = await json("/api/auth/sign-up/email", { name: "Test Co", email, password: "correct-horse-battery" });
    expect(response.status).toBe(200);
    return response.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
  }

  test("pages need a session; sign-up creates one", async () => {
    expect((await app.request("/app")).headers.get("location")).toBe("/sign-in");
    expect((await json("/api/chat", { message: "hi" })).status).toBe(401);
    expect((await app.request("/")).status).toBe(200);

    const cookie = await signUp("a@example.com");
    const page = await app.request("/app/assistant", { headers: { Cookie: cookie } });
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("2 of 2 requests left");

    const wrong = await json("/api/auth/sign-in/email", { email: "a@example.com", password: "wrong-password-here" });
    expect(wrong.status).toBe(401);
  });

  test("chat saves the reply and a draft order, which only its owner can approve", async () => {
    const alice = await signUp("alice@example.com");
    const bob = await signUp("bob@example.com");
    reply = {
      text: "You need **ABC** extinguishers.\n\n- Brackets\n- <script>alert(1)</script>",
      order: {
        title: "Fire extinguishers",
        lines: [
          { item: "5 lb ABC extinguisher", quantity: 15, kind: "requested", required: true, source: "purchase", supplier: "Acme", unitPrice: 50, url: "https://example.com/x" },
          { item: "Wall bracket", quantity: 15, kind: "accessory", required: true, source: "purchase" },
        ],
      },
    };

    // A request from another site is refused even with a valid session.
    expect((await json("/api/chat", { message: "x" }, alice, "https://evil.example")).status).toBe(403);

    const first = await json("/api/chat", { message: "I need 15 fire extinguishers" }, alice);
    expect(first.status).toBe(200);
    const data = (await first.json()) as { conversationId: string; html: string };
    expect(data.html).toContain("<b>ABC</b>");
    expect(data.html).not.toContain("<script>");
    expect(data.html).toContain("$750.00");
    expect(data.html).toContain("plus 1 item without a price");
    expect(seen.at(-1)!.sources).toEqual(["demo"]);

    const orderId = data.html.match(/data-order="([^"]+)"/)![1];
    expect((await json(`/api/orders/${orderId}/approve`, {}, bob)).status).toBe(404);
    const approved = await json(`/api/orders/${orderId}/approve`, {}, alice);
    expect(((await approved.json()) as { html: string }).html).toContain("Approved");

    // Bob can't read or continue Alice's conversation.
    expect((await json("/api/chat", { conversationId: data.conversationId, message: "more" }, bob)).status).toBe(404);
    const bobView = await (await app.request(`/app/assistant?c=${data.conversationId}`, { headers: { Cookie: bob } })).text();
    expect(bobView).not.toContain("ABC");

    // A follow-up carries the earlier turns, and the monthly allowance (2 here) is enforced.
    reply = { text: "Done." };
    expect((await json("/api/chat", { conversationId: data.conversationId, message: "thanks" }, alice)).status).toBe(200);
    expect(seen.at(-1)!.history).toHaveLength(3);
    const blocked = await json("/api/chat", { message: "one more" }, alice);
    expect(blocked.status).toBe(402);
    expect(((await blocked.json()) as { message: string }).message).toContain("Upgrade");
  });

  test("savings: import history, price check the biggest products, turn savings into an order", async () => {
    const cookie = await signUp("erin@example.com");
    const get = async (path: string) => (await app.request(path, { headers: { Cookie: cookie } })).text();
    expect(await get("/app")).toContain("sample order history");

    const form = (path: string, fields: Record<string, string>) =>
      app.request(path, { method: "POST", headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });
    expect((await form("/app/purchases", { csv: "date,vendor,product\n2026-01-01,A,B" })).status).toBe(400);
    const today = new Date().toISOString().slice(0, 10);
    const csv = ["date,vendor,sku,product,quantity,unit_price,location", `${today},Acme,G1,Gloves,10,12.00,North`, `${today},Acme,M1,Masks,2,8.00,North`].join("\n");
    expect((await form("/app/purchases", { csv })).status).toBe(302);
    const before = await get("/app");
    expect(before).not.toContain("sample order history");
    expect(before).toContain("No prices checked yet");

    const checked = await json("/api/price-check", {}, cookie);
    expect(checked.status).toBe(200);
    expect(priced.at(-1)).toEqual(["Gloves", "Masks"]); // biggest yearly spend first
    const after = await get("/app");
    expect(after).toContain("https://example.com/gloves");
    expect(after).toContain("Every product has been checked");
    expect(await get("/app/billing")).toContain("<b>1</b> of 2");

    expect((await json("/api/savings/order", {}, cookie)).status).toBe(200);
    const orders = await get("/app/orders");
    expect(orders).toContain("Reorder at lower prices (1 products)");
    expect(orders).toContain("You last paid $12.00 at Acme");

    expect((await form("/app/spend/budget", { budget: "100" })).status).toBe(302);
    const spend = await get("/app/spend");
    expect(spend).toContain("$36.00 over budget"); // 10 x $12 + 2 x $8 = $136 this month
  });

  test("a failed assistant call is not charged", async () => {
    const cookie = await signUp("carol@example.com");
    const failing = (await import("../src/app.js")).createApp({
      assistantReady: true,
      assistant: async () => {
        throw new Error("boom");
      },
    });
    const response = await failing.request("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN, Cookie: cookie },
      body: JSON.stringify({ message: "hello" }),
    });
    expect(response.status).toBe(502);
    expect(await (await app.request("/app/billing", { headers: { Cookie: cookie } })).text()).toContain("<b>0</b> of 2");
  });

  test("settings: a pasted sheet replaces the demo data; store connections need Pro; tokens are encrypted", async () => {
    const cookie = await signUp("dave@example.com");
    const save = (fields: Record<string, string>) =>
      app.request("/app/settings", { method: "POST", headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });

    expect((await save({ source: "csv", csv: "location,sku\nA,1" })).status).toBe(400);
    expect((await save({ source: "shopify", shopifyShop: "x.myshopify.com", shopifyToken: "shpat_secret" })).status).toBe(400);

    const ok = await save({ source: "csv", csv: "location,sku,name,on_hand,par_level,unit_cost\nNorth,EXT,Extinguisher,1,2,50\nSouth,EXT,Extinguisher,9,2,50", squareToken: "sq_secret" });
    expect(ok.status).toBe(302);
    const stock = await (await app.request("/app/stock", { headers: { Cookie: cookie } })).text();
    expect(stock).toContain("North");
    expect(stock).toContain("Extinguisher");
    expect(stock).not.toContain("Downtown Dental");

    const stored = await pool.query(`select secrets from account_settings`);
    expect(JSON.stringify(stored.rows)).not.toContain("sq_secret");
  });
});
