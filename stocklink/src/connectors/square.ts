import { randomUUID } from "node:crypto";
import type { Location, StockConnector, StockLevel } from "../types.js";

type Fetch = typeof fetch;

/** Square API. Needs an access token with ITEMS_READ, INVENTORY_READ and MERCHANT_PROFILE_READ (plus INVENTORY_WRITE to record transfers). */
export class SquareConnector implements StockConnector {
  readonly source = "square";

  constructor(
    private readonly config: { accessToken: string; sandbox?: boolean; apiVersion?: string },
    private readonly fetchFn: Fetch = fetch,
  ) {}

  private async call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const host = this.config.sandbox ? "connect.squareupsandbox.com" : "connect.squareup.com";
    const response = await this.fetchFn(`https://${host}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.accessToken}`,
        "Square-Version": this.config.apiVersion ?? "2025-10-16",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error(`Square returned ${response.status}: ${await response.text()}`);
    return (await response.json()) as T;
  }

  async listLocations(): Promise<Location[]> {
    const data = await this.call<{ locations?: { id: string; name: string; status?: string }[] }>("GET", "/v2/locations");
    return (data.locations ?? [])
      .filter((l) => l.status !== "INACTIVE")
      .map((l) => ({ id: `square:${l.id}`, name: l.name, source: this.source }));
  }

  async getStock(): Promise<StockLevel[]> {
    // 1. Counts per item variation per location.
    const counts: { catalog_object_id: string; location_id: string; quantity: string }[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.call<{ counts?: typeof counts; cursor?: string }>("POST", "/v2/inventory/counts/batch-retrieve", {
        states: ["IN_STOCK"],
        cursor,
      });
      counts.push(...(page.counts ?? []));
      cursor = page.cursor;
    } while (cursor);

    // 2. Names, SKUs and low-stock thresholds for those variations (1000 ids per call).
    type Variation = {
      id: string;
      item_variation_data?: {
        name?: string;
        sku?: string;
        item_id?: string;
        location_overrides?: { location_id: string; inventory_alert_threshold?: number }[];
        inventory_alert_threshold?: number;
      };
    };
    type Item = { id: string; item_data?: { name?: string } };
    const variations = new Map<string, Variation>();
    const items = new Map<string, Item>();
    const ids = [...new Set(counts.map((c) => c.catalog_object_id))];
    for (let i = 0; i < ids.length; i += 1000) {
      const page = await this.call<{ objects?: Variation[]; related_objects?: Item[] }>("POST", "/v2/catalog/batch-retrieve", {
        object_ids: ids.slice(i, i + 1000),
        include_related_objects: true,
      });
      for (const object of page.objects ?? []) variations.set(object.id, object);
      for (const object of page.related_objects ?? []) items.set(object.id, object);
    }

    return counts.flatMap((count) => {
      const data = variations.get(count.catalog_object_id)?.item_variation_data;
      if (!data?.sku) return []; // no SKU, nothing to match across locations
      const itemName = data.item_id ? items.get(data.item_id)?.item_data?.name : undefined;
      const override = data.location_overrides?.find((o) => o.location_id === count.location_id);
      return [
        {
          locationId: `square:${count.location_id}`,
          sku: data.sku,
          name: [itemName, data.name].filter(Boolean).join(" – ") || data.sku,
          onHand: Number(count.quantity),
          // Square's low-stock alert threshold is the closest thing it has to a par level.
          parLevel: override?.inventory_alert_threshold ?? data.inventory_alert_threshold,
          sourceItemId: count.catalog_object_id,
        },
      ];
    });
  }

  async transfer(move: { from: StockLevel; toLocationId: string; quantity: number }): Promise<void> {
    const id = (locationId: string) => locationId.replace(/^square:/, "");
    await this.call("POST", "/v2/inventory/changes/batch-create", {
      idempotency_key: randomUUID(),
      changes: [
        {
          type: "TRANSFER",
          transfer: {
            from_location_id: id(move.from.locationId),
            to_location_id: id(move.toLocationId),
            catalog_object_id: move.from.sourceItemId,
            state: "IN_STOCK",
            quantity: String(move.quantity),
            occurred_at: new Date().toISOString(),
          },
        },
      ],
    });
  }
}
