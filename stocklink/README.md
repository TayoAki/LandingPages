# StockLink

AI that lowers a dental practice's supply costs.

- **Savings report:** import your order history and the AI checks each product against publicly listed prices at other suppliers. You see what you pay, the best price found (with a link), the yearly saving, and a cheaper substitute where one is safe to suggest.
- **One order:** turn the savings into a single draft order across suppliers, or ask the assistant for anything else ("15 fire extinguishers"). A person approves every order; nothing is bought automatically.
- **Spend:** yearly spend by supplier, location, month and product, against a monthly budget.
- **Inventory:** with several locations, it moves spare stock between clinics before buying more.
- **MCP:** the inventory tools are an MCP server, so other AI agents can use them too.

StockLink compares public prices. It is not a supplier and does not negotiate contract pricing.

## Run it locally

You need Node 22+ and a Postgres database.

```bash
npm install
```

```bash
cp .env.example .env
```

Fill in `DATABASE_URL`, `BETTER_AUTH_SECRET` and `ANTHROPIC_API_KEY`, then:

```bash
node --env-file=.env --import tsx src/main.ts
```

Open http://localhost:3210 and create an account. New accounts start on demo data (three dental clinics). Tables are created on startup.

```bash
TEST_DATABASE_URL=postgres://user:password@localhost:5432/stocklink_test npm test
```

The app tests wipe that database, so point it at a throwaway one. Without `TEST_DATABASE_URL` only the engine, connector and MCP tests run.

## Deploy on Railway

1. New project from this repo, with the service's root directory set to `stocklink`.
2. Add a Postgres database and reference its `DATABASE_URL` in the service.
3. Set `BETTER_AUTH_SECRET` (`openssl rand -hex 32`) and `ANTHROPIC_API_KEY`.
4. Generate a public domain. The app reads it from `RAILWAY_PUBLIC_DOMAIN`; set `BETTER_AUTH_URL` instead if you use a custom domain.

`railway.json` sets the start command and the `/health` check.

## Billing

Billing is off until all three Stripe settings are present.

1. In Stripe, create a product with a monthly recurring price and put its id in `STRIPE_PRO_PRICE_ID`.
2. Add a webhook endpoint at `<public URL>/api/auth/stripe/webhook` for the `checkout.session.completed` and `customer.subscription.*` events; put its signing secret in `STRIPE_WEBHOOK_SECRET`.
3. Set `STRIPE_SECRET_KEY`.

| Plan | AI requests a month | Inventory sources |
| --- | --- | --- |
| Free | 10 (`FREE_REQUESTS`) | Demo data, spreadsheet |
| Pro, $99 (`PRO_PRICE_USD`) | 200 (`PRO_REQUESTS`) | Plus Shopify and Square |

One request is one assistant message or one price check of five products. A request that fails is not counted. Each request costs model tokens and web searches, so measure the real cost per request before fixing these numbers.

## How it is built

| File | Role |
| --- | --- |
| `src/main.ts` | Entry point: migrations, then the web server |
| `src/app.ts` | Routes and access rules |
| `src/auth.ts` | Better Auth (email and password) and its Stripe plugin; plans |
| `src/accounts.ts` | Per-account stock source, encrypted store tokens, monthly usage |
| `src/assistant.ts` | The assistant: Claude with the stock tools, web search and `propose_order` |
| `src/savings.ts` | Order history import and the savings report maths |
| `src/pricecheck.ts` | The AI price check: Claude with web search, five products per call |
| `src/engine.ts` | The transfer-before-buy plan |
| `src/connectors/` | Shopify, Square and spreadsheet stock sources |
| `src/server.ts` | The MCP server (also runs standalone: `npm run mcp`) |
| `src/views.ts`, `src/views-savings.ts` | Server-rendered pages |

The assistant uses the Anthropic SDK's tool runner with `claude-opus-5-5` (override with `ASSISTANT_MODEL`). It reaches stock through the MCP server in-process.

### Standalone MCP server

```json
{
  "mcpServers": {
    "stocklink": {
      "command": "npx",
      "args": ["tsx", "/path/to/stocklink/src/server.ts"],
      "env": { "STOCK_SOURCES": "demo" }
    }
  }
}
```

`STOCK_SOURCES` is a comma-separated list of `demo`, `csv` (`STOCK_CSV_PATH`), `shopify` (`SHOPIFY_SHOP`, `SHOPIFY_ACCESS_TOKEN`) and `square` (`SQUARE_ACCESS_TOKEN`). Tools: `list_locations`, `get_stock`, `plan_replenishment`, `record_transfer`.

### Order history format

`date, vendor, product, quantity, unit_price` are required; `sku, manufacturer, location` are optional. See `data/demo-purchases.csv`, which is also the sample shown to new accounts.

### Inventory spreadsheet format

`location, sku, name, on_hand, par_level, target_level, daily_usage, expires_at, unit_cost` (the first four are required). See `data/demo-dental.csv`.

## Not built yet

- **Supplier account sync.** Order history comes from a pasted CSV, not from connecting supplier logins or reading invoices.
- **Negotiated or logged-in prices.** Only publicly listed prices are compared, and many dental distributors hide theirs behind a login.
- **Repeatable price checks.** Two runs on the same product can find different offers; each result links to the page it came from so it can be confirmed.

- **Automatic checkout.** Approving an order marks it approved and gives supplier links; a person places it.
- **Email.** No email verification or password reset, because no mail provider is connected.
- **Teams.** One sign-in per account.
- **Live Shopify and Square.** The connectors are tested against mocked API responses, not real stores. Shopify and Square have no reorder points, so the transfer plan needs those from a spreadsheet for now.
- **Stripe end to end.** Subscription tables, plan lookup and webhook signature checking are tested; a real checkout has not been run.
- **A hosted MCP endpoint per account.** The MCP server runs standalone or in-process only.
