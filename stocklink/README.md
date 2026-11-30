# StockLink

Move stock between your locations before you buy more.

StockLink reads current stock from every location of a multi-site business (dental and medical groups, Shopify shops, Square sellers), works out which shortages another location can cover, and lists only the remainder as purchases. It is exposed as an MCP server, so any AI agent can ask for stock and a plan, and it ships with a small dashboard that uses the same MCP tools.

## Run it

```bash
npm install
```

```bash
npm run web
```

Open http://localhost:3210. With no configuration it shows a bundled demo: a three-clinic dental group.

```bash
npm test
```

## Use it from an AI agent (MCP)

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

| Tool | What it does |
| --- | --- |
| `list_locations` | Every location across all connected systems |
| `get_stock` | Stock on hand per item per location; filter by location, SKU or low stock |
| `plan_replenishment` | The transfer-before-buy plan: moves first, then purchases |
| `record_transfer` | Writes an approved move back to Shopify or Square |

## Stock sources

Set `STOCK_SOURCES` to a comma-separated list. Sources can be combined; items are matched across locations by SKU.

| Source | Settings | Writes transfers back |
| --- | --- | --- |
| `demo` | none | no |
| `csv` | `STOCK_CSV_PATH` | no |
| `shopify` | `SHOPIFY_SHOP` (e.g. `my-shop.myshopify.com`), `SHOPIFY_ACCESS_TOKEN` | yes |
| `square` | `SQUARE_ACCESS_TOKEN`, optional `SQUARE_SANDBOX=true` | yes |

The CSV columns are `location, sku, name, on_hand, par_level, target_level, daily_usage, expires_at, unit_cost` (the first four are required). See `data/demo-dental.csv`.

Shopify and Square do not store reorder points, usage or expiry dates. Supply them in a JSON file and point `STOCK_POLICY_PATH` at it:

```json
{
  "defaultParLevel": 5,
  "items": {
    "TEE-M": { "parLevel": 10, "targetLevel": 30, "dailyUsage": 2 },
    "TEE-M@shopify:gid://shopify/Location/1": { "parLevel": 20 }
  }
}
```

## How the plan is made

1. A location needs an item when it is at or below its reorder point (`par_level`); it is refilled to `target_level` (twice the reorder point if not set).
2. Another location can give stock it will not use before it expires, down to its own reorder point, and any stock above its own target level.
3. Expiring stock is only sent to a location that can use it in time.
4. Whatever transfers do not cover is listed as a purchase.

## Not built yet

- The Shopify and Square connectors are tested against mocked API responses, not live accounts.
- No sign-in, accounts or billing: this is the engine and a single-tenant dashboard.
- No approval workflow in the dashboard; `record_transfer` is only reachable through MCP.
- Transfers between two different systems (for example Shopify to Square) are recommended but cannot be recorded automatically.
