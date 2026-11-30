import { Hono } from "hono";
import {
  connectorsFor,
  getBudget,
  getFindings,
  getPurchases,
  getSettings,
  PRO_SOURCES,
  recordUsage,
  replacePurchases,
  saveFindings,
  saveSettings,
  setBudget,
  usageFor,
  type SourceName,
} from "./accounts.js";
import { runAssistant, type AssistantResult, type Order } from "./assistant.js";
import { auth, baseURL, billingEnabled, planFor } from "./auth.js";
import { CsvConnector } from "./connectors/csv.js";
import { pool } from "./db.js";
import { checkPrices } from "./pricecheck.js";
import { buildReport, parsePurchases, type PriceFinding, type ProductLine } from "./savings.js";
import { snapshot } from "./sources.js";
import type { StockConnector } from "./types.js";
import { assistantPage, authPage, billingPage, landingPage, orderCard, ordersPage, renderReply, settingsPage, stockPage } from "./views.js";
import { savingsPage, spendPage } from "./views-savings.js";

type User = { id: string; email: string };
type PriceCheck = (lines: ProductLine[]) => Promise<Map<string, PriceFinding>>;
type Assistant = (input: { history: { role: "user" | "assistant"; content: string }[]; connectors: StockConnector[] }) => Promise<AssistantResult>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `assistant` is injectable so tests can run without calling the model. */
export function createApp(deps: { assistant?: Assistant; priceCheck?: PriceCheck; assistantReady?: boolean } = {}) {
  const assistant = deps.assistant ?? runAssistant;
  const priceCheck = deps.priceCheck ?? ((lines: ProductLine[]) => checkPrices(lines));
  const assistantReady = deps.assistantReady ?? Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const app = new Hono<{ Variables: { user: User } }>();

  app.get("/health", (c) => c.text("ok"));
  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

  const currentUser = async (headers: Headers): Promise<User | null> => {
    const session = await auth.api.getSession({ headers });
    return session ? { id: session.user.id, email: session.user.email } : null;
  };

  app.get("/", async (c) => ((await currentUser(c.req.raw.headers)) ? c.redirect("/app") : c.html(landingPage())));
  app.get("/sign-in", (c) => c.html(authPage("sign-in")));
  app.get("/sign-up", (c) => c.html(authPage("sign-up")));

  // Everything below needs a signed-in user. Writes must also come from our own pages.
  app.use("/app/*", async (c, next) => {
    const user = await currentUser(c.req.raw.headers);
    if (!user) return c.redirect("/sign-in");
    c.set("user", user);
    await next();
  });
  app.use("/app", async (c, next) => {
    const user = await currentUser(c.req.raw.headers);
    if (!user) return c.redirect("/sign-in");
    c.set("user", user);
    await next();
  });
  app.use("/api/*", async (c, next) => {
    const user = await currentUser(c.req.raw.headers);
    if (!user) return c.json({ message: "Sign in first." }, 401);
    c.set("user", user);
    await next();
  });
  app.use("*", async (c, next) => {
    if (c.req.method !== "GET" && !c.req.path.startsWith("/api/auth/") && c.req.header("origin") !== new URL(baseURL).origin) {
      return c.json({ message: "Request blocked: it did not come from this site." }, 403);
    }
    await next();
  });

  const reportFor = async (userId: string) => {
    const [{ purchases, sample }, findings] = await Promise.all([getPurchases(userId), getFindings(userId)]);
    return { report: buildReport(purchases, findings), sample };
  };

  app.get("/app", async (c) => {
    const user = c.get("user");
    const [{ report, sample }, usage] = await Promise.all([reportFor(user.id), usageFor(user.id)]);
    const notice = c.req.query("imported") === "1" ? "Order history imported. Run a price check to see your savings." : undefined;
    return c.html(savingsPage({ user, report, sample, usage, ready: assistantReady, notice }));
  });

  app.post("/app/purchases", async (c) => {
    const user = c.get("user");
    const form = await c.req.parseBody();
    const csv = typeof form.csv === "string" ? form.csv.slice(0, 2_000_000) : "";
    try {
      const purchases = parsePurchases(csv);
      if (!purchases.length) throw new Error("The order history has no rows.");
      await replacePurchases(user.id, purchases);
    } catch (error) {
      const [{ report, sample }, usage] = await Promise.all([reportFor(user.id), usageFor(user.id)]);
      return c.html(savingsPage({ user, report, sample, usage, ready: assistantReady, error: (error as Error).message, csv }), 400);
    }
    return c.redirect("/app?imported=1");
  });

  // Checks the next five unchecked products, biggest yearly spend first. One request from the allowance.
  app.post("/api/price-check", async (c) => {
    const user = c.get("user");
    if (!assistantReady) return c.json({ message: "The AI is not switched on yet." }, 503);
    const usage = await usageFor(user.id);
    if (usage.used >= usage.limit) {
      return c.json({ message: `You have used all ${usage.limit} AI requests this month.${usage.plan === "free" ? " Upgrade on the Billing page for more." : ""}` }, 402);
    }
    const { report } = await reportFor(user.id);
    const batch = report.lines.filter((l) => !l.checked).slice(0, 5);
    if (!batch.length) return c.json({ message: "Every product has already been checked." }, 400);
    let findings: Map<string, PriceFinding>;
    try {
      findings = await priceCheck(batch);
    } catch (error) {
      console.error("Price check failed", error);
      return c.json({ message: "The price check hit a problem. Nothing was used from your allowance; try again." }, 502);
    }
    await saveFindings(user.id, findings);
    await recordUsage(user.id, "price_check");
    return c.json({ checked: batch.length });
  });

  // Turns every saving found into one draft order, at the most recent order quantity.
  app.post("/api/savings/order", async (c) => {
    const user = c.get("user");
    const { report } = await reportFor(user.id);
    const lines: Order["lines"] = report.lines
      .filter((l) => l.saving > 0 && l.finding?.sameProduct)
      .map((l) => ({
        item: l.product,
        quantity: l.lastQuantity,
        kind: "requested" as const,
        required: true,
        source: "purchase" as const,
        supplier: l.finding!.sameProduct!.vendor,
        unitPrice: l.finding!.sameProduct!.price,
        url: l.finding!.sameProduct!.url,
        note: `You last paid $${l.paid.toFixed(2)} at ${l.vendor}. Same quantity as your last order.`,
      }));
    if (!lines.length) return c.json({ message: "There are no savings to order yet. Run a price check first." }, 400);
    await pool.query(`insert into orders (user_id, title, lines) values ($1, $2, $3)`, [user.id, `Reorder at lower prices (${lines.length} products)`, JSON.stringify(lines)]);
    return c.json({ created: lines.length });
  });

  app.get("/app/spend", async (c) => {
    const user = c.get("user");
    const [{ report, sample }, budget] = await Promise.all([reportFor(user.id), getBudget(user.id)]);
    const thisMonth = report.byMonth.find((m) => m.month === new Date().toISOString().slice(0, 7))?.spend ?? 0;
    return c.html(spendPage({ user, report, sample, budget, thisMonth, saved: c.req.query("saved") === "1" }));
  });

  app.post("/app/spend/budget", async (c) => {
    const form = await c.req.parseBody();
    const value = Number(form.budget);
    await setBudget(c.get("user").id, Number.isFinite(value) && value > 0 ? Math.round(value) : null);
    return c.redirect("/app/spend?saved=1");
  });

  app.get("/app/assistant", async (c) => {
    const user = c.get("user");
    const id = c.req.query("c");
    let messages: { role: string; html: string }[] = [];
    let conversationId: string | undefined;
    if (id && UUID.test(id)) {
      const owned = await pool.query(`select 1 from conversations where id = $1 and user_id = $2`, [id, user.id]);
      if (owned.rows.length) {
        conversationId = id;
        const [rows, orders] = await Promise.all([
          pool.query(`select role, content from messages where conversation_id = $1 order by id`, [id]),
          pool.query(`select id, title, status, lines from orders where conversation_id = $1 order by created_at`, [id]),
        ]);
        messages = rows.rows.map((m) => ({ role: m.role, html: renderReply(m.content) }));
        if (orders.rows.length) messages.push({ role: "assistant", html: orders.rows.map(orderCard).join("") });
      }
    }
    return c.html(assistantPage({ user, conversationId, messages, usage: await usageFor(user.id), ready: assistantReady }));
  });

  app.post("/api/chat", async (c) => {
    const user = c.get("user");
    const body = await c.req.json().catch(() => ({}));
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
    if (!message) return c.json({ message: "Type a message first." }, 400);
    if (!assistantReady) return c.json({ message: "The assistant is not switched on yet." }, 503);

    const usage = await usageFor(user.id);
    if (usage.used >= usage.limit) {
      return c.json({ message: `You have used all ${usage.limit} requests on the ${usage.plan === "pro" ? "Pro" : "Free"} plan this month.${usage.plan === "free" ? " Upgrade on the Billing page for more." : ""}` }, 402);
    }

    let conversationId: string = body.conversationId;
    if (conversationId) {
      if (!UUID.test(conversationId)) return c.json({ message: "Conversation not found." }, 404);
      const owned = await pool.query(`select 1 from conversations where id = $1 and user_id = $2`, [conversationId, user.id]);
      if (!owned.rows.length) return c.json({ message: "Conversation not found." }, 404);
    } else {
      const created = await pool.query(`insert into conversations (user_id, title) values ($1, $2) returning id`, [user.id, message.slice(0, 80)]);
      conversationId = created.rows[0].id;
    }

    const previous = await pool.query(`select role, content from messages where conversation_id = $1 order by id`, [conversationId]);
    const history = [...previous.rows, { role: "user" as const, content: message }];

    let result: AssistantResult;
    try {
      result = await assistant({ history, connectors: await connectorsFor(user.id, usage.plan) });
    } catch (error) {
      // Nothing is stored, so a failed request does not count against the monthly allowance.
      console.error("Assistant failed", error);
      return c.json({ message: "The assistant hit a problem. Nothing was used from your allowance; try again." }, 502);
    }

    await pool.query(`insert into messages (conversation_id, user_id, role, content) values ($1, $2, 'user', $3), ($1, $2, 'assistant', $4)`, [
      conversationId,
      user.id,
      message,
      result.text,
    ]);
    await recordUsage(user.id, "chat");
    let card = "";
    if (result.order) {
      const saved = await pool.query(`insert into orders (user_id, conversation_id, title, lines) values ($1, $2, $3, $4) returning id, title, status, lines`, [
        user.id,
        conversationId,
        result.order.title,
        JSON.stringify(result.order.lines),
      ]);
      card = orderCard(saved.rows[0]);
    }
    return c.json({ conversationId, html: renderReply(result.text) + card });
  });

  app.post("/api/orders/:id/approve", async (c) => {
    const id = c.req.param("id");
    if (!UUID.test(id)) return c.json({ message: "Order not found." }, 404);
    const updated = await pool.query(
      `update orders set status = 'approved', approved_at = now() where id = $1 and user_id = $2 returning id, title, status, lines`,
      [id, c.get("user").id],
    );
    if (!updated.rows.length) return c.json({ message: "Order not found." }, 404);
    return c.json({ html: orderCard(updated.rows[0]) });
  });

  app.get("/app/stock", async (c) => {
    const user = c.get("user");
    const [plan, settings] = await Promise.all([planFor(user.id), getSettings(user.id)]);
    const data = await snapshot(await connectorsFor(user.id, plan), {});
    return c.html(stockPage({ user, ...data, source: data.locations[0]?.source ?? settings.source }));
  });

  app.get("/app/orders", async (c) => {
    const user = c.get("user");
    const orders = await pool.query(`select id, title, status, lines from orders where user_id = $1 order by created_at desc limit 50`, [user.id]);
    return c.html(ordersPage({ user, orders: orders.rows as { id: string; title: string; status: string; lines: Order["lines"] }[] }));
  });

  app.get("/app/settings", async (c) => {
    const user = c.get("user");
    return c.html(settingsPage({ user, settings: await getSettings(user.id), plan: await planFor(user.id), saved: c.req.query("saved") === "1" }));
  });

  app.post("/app/settings", async (c) => {
    const user = c.get("user");
    const form = await c.req.parseBody();
    const text = (name: string) => (typeof form[name] === "string" ? (form[name] as string).trim() : "");
    const [plan, current] = await Promise.all([planFor(user.id), getSettings(user.id)]);
    const source = (["demo", "csv", "shopify", "square"].includes(text("source")) ? text("source") : "demo") as SourceName;
    const next = {
      source,
      csv: source === "csv" ? text("csv").slice(0, 2_000_000) : current.csv,
      secrets: {
        shopifyShop: text("shopifyShop") || current.secrets.shopifyShop,
        shopifyToken: text("shopifyToken") || current.secrets.shopifyToken,
        squareToken: text("squareToken") || current.secrets.squareToken,
      },
    };

    let error: string | undefined;
    if (PRO_SOURCES.includes(source) && plan !== "pro") error = "Shopify and Square connections are part of the Pro plan.";
    else if (source === "shopify" && !/^[a-z0-9-]+\.myshopify\.com$/i.test(next.secrets.shopifyShop ?? "")) error = "Enter the shop address as my-shop.myshopify.com.";
    else if (source === "shopify" && !next.secrets.shopifyToken) error = "Enter the Shopify access token.";
    else if (source === "square" && !next.secrets.squareToken) error = "Enter the Square access token.";
    else if (source === "csv") {
      try {
        const rows = await new CsvConnector({ text: next.csv ?? "" }).getStock();
        if (!rows.length) error = "The sheet has no rows.";
        else if (rows.some((r) => !Number.isFinite(r.onHand))) error = "Every row needs a number in on_hand.";
      } catch (e) {
        error = (e as Error).message;
      }
    }
    if (error) return c.html(settingsPage({ user, settings: next, plan, saved: false, error }), 400);
    await saveSettings(user.id, next);
    return c.redirect("/app/settings?saved=1");
  });

  app.get("/app/billing", async (c) => {
    const user = c.get("user");
    return c.html(billingPage({ user, usage: await usageFor(user.id), enabled: billingEnabled }));
  });

  return app;
}
