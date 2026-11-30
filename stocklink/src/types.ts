/** One place that holds stock: a clinic, a shop, a warehouse. */
export interface Location {
  /** Unique across all sources, e.g. "shopify:gid://shopify/Location/1". */
  id: string;
  name: string;
  /** Which connector it came from. */
  source: string;
}

/** What one location holds of one item. */
export interface StockLevel {
  locationId: string;
  /** Items are matched across locations by SKU. */
  sku: string;
  name: string;
  onHand: number;
  /** Reorder point: at or below this the location needs more. */
  parLevel?: number;
  /** Level to refill to. Defaults to twice the par level. */
  targetLevel?: number;
  /** Average units used or sold per day. */
  dailyUsage?: number;
  /** Earliest expiry of the stock on hand (ISO date). */
  expiresAt?: string;
  unitCost?: number;
  /** The source system's own id for the item, needed to write a transfer back. */
  sourceItemId?: string;
}

export interface Transfer {
  sku: string;
  name: string;
  fromLocationId: string;
  toLocationId: string;
  quantity: number;
  reason: "surplus" | "expiring";
  /** quantity × unit cost: what the group avoids buying. */
  value: number;
}

export interface Purchase {
  sku: string;
  name: string;
  locationId: string;
  quantity: number;
  cost: number;
}

export interface Plan {
  transfers: Transfer[];
  purchases: Purchase[];
  /** Purchase spend avoided by moving stock instead. */
  savedByTransfers: number;
  /** Value of stock that would have expired unused and is now moved to where it will be used. */
  expiryRescued: number;
  purchaseCost: number;
}

/** A system that knows stock levels. Read is required; writing transfers back is optional. */
export interface StockConnector {
  readonly source: string;
  listLocations(): Promise<Location[]>;
  getStock(): Promise<StockLevel[]>;
  /** Records a move between two of this source's own locations. */
  transfer?(move: { from: StockLevel; toLocationId: string; quantity: number }): Promise<void>;
}

/** Par levels, usage and expiry for systems (Shopify, Square) that don't store them. */
export interface Policy {
  /** Applied to any item with no par level of its own. */
  defaultParLevel?: number;
  /** Keyed by SKU, optionally narrowed with "SKU@locationId". */
  items?: Record<string, Pick<StockLevel, "parLevel" | "targetLevel" | "dailyUsage" | "expiresAt" | "unitCost">>;
}
