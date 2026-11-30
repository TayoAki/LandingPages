import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { baseURL, billingEnabled, migrateAuthTables } from "./auth.js";
import { migrateAppTables } from "./db.js";

await migrateAuthTables();
await migrateAppTables();

const port = Number(process.env.PORT ?? 3210);
serve({ fetch: createApp().fetch, port }, () => {
  console.log(`StockLink listening on ${port} (${baseURL}). Billing ${billingEnabled ? "on" : "off"}.`);
});
