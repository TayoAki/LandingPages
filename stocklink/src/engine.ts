import type { Plan, Policy, Purchase, StockLevel, Transfer } from "./types.js";

const DAY = 86_400_000;

/** Fills in par levels, usage, expiry and cost from the policy where the source system has none. */
export function applyPolicy(stock: StockLevel[], policy: Policy = {}): StockLevel[] {
  return stock.map((level) => {
    const extra = { ...policy.items?.[level.sku], ...policy.items?.[`${level.sku}@${level.locationId}`] };
    return {
      ...level,
      parLevel: level.parLevel ?? extra.parLevel ?? policy.defaultParLevel,
      targetLevel: level.targetLevel ?? extra.targetLevel,
      dailyUsage: level.dailyUsage ?? extra.dailyUsage,
      expiresAt: level.expiresAt ?? extra.expiresAt,
      unitCost: level.unitCost ?? extra.unitCost,
    };
  });
}

function daysUntil(date: string | undefined, now: Date) {
  return date ? Math.floor((new Date(date).getTime() - now.getTime()) / DAY) : Infinity;
}

/** Units that will expire before this location can use them. */
function expiringUnused(level: StockLevel, now: Date) {
  if (!level.expiresAt || level.dailyUsage === undefined) return 0;
  const usable = Math.max(0, daysUntil(level.expiresAt, now)) * level.dailyUsage;
  return Math.max(0, Math.floor(level.onHand - usable));
}

/**
 * Transfer before buy. For every item a location is short of, take it first from locations that
 * hold stock about to expire unused, then from locations above their refill level, and only buy
 * what is still missing.
 */
export function planReplenishment(stock: StockLevel[], now = new Date()): Plan {
  const transfers: Transfer[] = [];
  const purchases: Purchase[] = [];

  const bySku = new Map<string, StockLevel[]>();
  for (const level of stock) bySku.set(level.sku, [...(bySku.get(level.sku) ?? []), level]);

  for (const levels of bySku.values()) {
    const target = (l: StockLevel) => l.targetLevel ?? (l.parLevel ?? 0) * 2;
    const unitCost = levels.find((l) => l.unitCost !== undefined)?.unitCost ?? 0;

    // What each location can give away without dropping below its own refill level
    // ("surplus") or, for stock it can't use before expiry, below its reorder point ("expiring").
    const donors = levels
      .map((l) => {
        const expiring = Math.min(expiringUnused(l, now), Math.max(0, l.onHand - (l.parLevel ?? 0)));
        const surplus = Math.max(0, l.onHand - Math.max(target(l), l.parLevel ?? 0));
        return { level: l, expiring, available: Math.max(expiring, surplus) };
      })
      .filter((d) => d.available > 0)
      .sort((a, b) => b.expiring - a.expiring || b.available - a.available);

    const needs = levels
      .filter((l) => l.parLevel !== undefined && l.onHand <= l.parLevel && target(l) > l.onHand)
      .map((l) => ({ level: l, need: target(l) - l.onHand }))
      // Most urgent first: fewest days of stock left.
      .sort((a, b) => a.level.onHand / (a.level.dailyUsage || 1) - b.level.onHand / (b.level.dailyUsage || 1));

    for (const need of needs) {
      for (const donor of donors) {
        if (need.need === 0) break;
        if (donor.available === 0 || donor.level.locationId === need.level.locationId) continue;
        // Don't send stock the receiver can't use before it expires either.
        const days = daysUntil(donor.level.expiresAt, now);
        const usableThere =
          days === Infinity || need.level.dailyUsage === undefined
            ? Infinity
            : Math.max(0, Math.floor(days * need.level.dailyUsage - need.level.onHand));
        const quantity = Math.min(need.need, donor.available, usableThere);
        if (quantity <= 0) continue;

        const expiringPart = Math.min(quantity, donor.expiring);
        transfers.push({
          sku: need.level.sku,
          name: need.level.name,
          fromLocationId: donor.level.locationId,
          toLocationId: need.level.locationId,
          quantity,
          reason: expiringPart > 0 ? "expiring" : "surplus",
          value: quantity * unitCost,
        });
        donor.available -= quantity;
        donor.expiring -= expiringPart;
        need.need -= quantity;
      }
      if (need.need > 0) {
        purchases.push({
          sku: need.level.sku,
          name: need.level.name,
          locationId: need.level.locationId,
          quantity: need.need,
          cost: need.need * unitCost,
        });
      }
    }
  }

  const sum = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100;
  return {
    transfers,
    purchases,
    savedByTransfers: sum(transfers.map((t) => t.value)),
    expiryRescued: sum(transfers.filter((t) => t.reason === "expiring").map((t) => t.value)),
    purchaseCost: sum(purchases.map((p) => p.cost)),
  };
}
