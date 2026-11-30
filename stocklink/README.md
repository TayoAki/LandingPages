# StockLink

A purchasing and inventory assistant for businesses with several locations (dental and medical groups, Shopify shops, Square sellers).

- **Shopping:** say what you need ("15 fire extinguishers"). The assistant checks your own stock first, adds the things nobody thinks of (fittings, compliance items, servicing), finds suppliers and prices on the web, and saves a draft order. A person approves it; nothing is bought automatically.
- **Inventory:** ask what is running low or about to expire. It reads live counts and applies one rule: move stock between locations before buying more.
- **MCP:** the stock tools are an MCP server, so other AI agents can use them too.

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

| Plan | Assistant requests a month | Stock sources |
| --- | --- | --- |
| Free | 10 (`FREE_REQUESTS`) | Demo data, spreadsheet |
| Pro, $99 (`PRO_PRICE_USD`) | 200 (`PRO_REQUESTS`) | Plus Shopify and Square |

A request that fails is not counted. Each request costs model tokens and web searches, so measure the real cost per request before fixing these numbers.

## How it is built

| File | Role |
| --- | --- |
| `src/main.ts` | Entry point: migrations, then the web server |
| `src/app.ts` | Routes and access rules |
| `src/auth.ts` | Better Auth (email and password) and its Stripe plugin; plans |
| `src/accounts.ts` | Per-account stock source, encrypted store tokens, monthly usage |
| `src/assistant.ts` | The assistant: Claude with the stock tools, web search and `propose_order` |
| `src/engine.ts` | The transfer-before-buy plan |
| `src/connectors/` | Shopify, Square and spreadsheet stock sources |
| `src/server.ts` | The MCP server (also runs standalone: `npm run mcp`) |
| `src/views.ts` | Server-rendered pages |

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

### Spreadsheet format

`location, sku, name, on_hand, par_level, target_level, daily_usage, expires_at, unit_cost` (the first four are required). See `data/demo-dental.csv`.

## Not built yet

- **Automatic checkout.** Approving an order marks it approved and gives supplier links; a person places it.
- **Email.** No email verification or password reset, because no mail provider is connected.
- **Teams.** One sign-in per account.
- **Live Shopify and Square.** The connectors are tested against mocked API responses, not real stores. Shopify and Square have no reorder points, so the transfer plan needs those from a spreadsheet for now.
- **Stripe end to end.** Subscription tables, plan lookup and webhook signature checking are tested; a real checkout has not been run.
- **A hosted MCP endpoint per account.** The MCP server runs standalone or in-process only.
