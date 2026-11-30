import type { Location, StockConnector, StockLevel } from "../types.js";

type Fetch = typeof fetch;

/**
 * Shopify Admin GraphQL API. Needs an Admin API access token with the read_inventory,
 * read_locations and read_products scopes (plus write_inventory to record transfers).
 */
export class ShopifyConnector implements StockConnector {
  readonly source = "shopify";

  constructor(
    private readonly config: { shop: string; accessToken: string; apiVersion?: string },
    private readonly fetchFn: Fetch = fetch,
  ) {}

  private async graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const version = this.config.apiVersion ?? "2025-10";
    const response = await this.fetchFn(`https://${this.config.shop}/admin/api/${version}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": this.config.accessToken },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw new Error(`Shopify returned ${response.status}: ${await response.text()}`);
    const body = (await response.json()) as { data?: T; errors?: unknown };
    if (body.errors || !body.data) throw new Error(`Shopify error: ${JSON.stringify(body.errors)}`);
    return body.data;
  }

  async listLocations(): Promise<Location[]> {
    const data = await this.graphql<{ locations: { nodes: { id: string; name: string }[] } }>(
      `{ locations(first: 100) { nodes { id name } } }`,
    );
    return data.locations.nodes.map((l) => ({ id: `shopify:${l.id}`, name: l.name, source: this.source }));
  }

  async getStock(): Promise<StockLevel[]> {
    type Page = {
      inventoryItems: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: {
          id: string;
          sku: string | null;
          unitCost: { amount: string } | null;
          variant: { displayName: string } | null;
          inventoryLevels: { nodes: { location: { id: string }; quantities: { name: string; quantity: number }[] }[] };
        }[];
      };
    };
    const levels: StockLevel[] = [];
    let cursor: string | null = null;
    do {
      const data: Page = await this.graphql<Page>(
        `query ($cursor: String) {
          inventoryItems(first: 100, after: $cursor) {
            pageInfo { hasNextPage endCursor }
            nodes {
              id sku unitCost { amount } variant { displayName }
              inventoryLevels(first: 50) { nodes { location { id } quantities(names: ["available"]) { name quantity } } }
            }
          }
        }`,
        { cursor },
      );
      for (const item of data.inventoryItems.nodes) {
        if (!item.sku) continue; // no SKU, nothing to match across locations
        for (const level of item.inventoryLevels.nodes) {
          levels.push({
            locationId: `shopify:${level.location.id}`,
            sku: item.sku,
            name: item.variant?.displayName ?? item.sku,
            onHand: level.quantities.find((q) => q.name === "available")?.quantity ?? 0,
            unitCost: item.unitCost ? Number(item.unitCost.amount) : undefined,
            sourceItemId: item.id,
          });
        }
      }
      cursor = data.inventoryItems.pageInfo.hasNextPage ? data.inventoryItems.pageInfo.endCursor : null;
    } while (cursor);
    return levels;
  }

  /** Takes the quantity off one location and adds it to the other in a single adjustment. */
  async transfer(move: { from: StockLevel; toLocationId: string; quantity: number }): Promise<void> {
    const gid = (id: string) => id.replace(/^shopify:/, "");
    const data = await this.graphql<{ inventoryAdjustQuantities: { userErrors: { message: string }[] } }>(
      `mutation ($input: InventoryAdjustQuantitiesInput!) {
        inventoryAdjustQuantities(input: $input) { userErrors { message } }
      }`,
      {
        input: {
          name: "available",
          reason: "movement_created",
          changes: [
            { inventoryItemId: move.from.sourceItemId, locationId: gid(move.from.locationId), delta: -move.quantity },
            { inventoryItemId: move.from.sourceItemId, locationId: gid(move.toLocationId), delta: move.quantity },
          ],
        },
      },
    );
    const errors = data.inventoryAdjustQuantities.userErrors;
    if (errors.length) throw new Error(`Shopify refused the transfer: ${errors.map((e) => e.message).join("; ")}`);
  }
}
