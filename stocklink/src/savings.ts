import { parseCsv } from "./connectors/csv.js";

/** One line of a past supply order. */
export interface Purchase {
  date: string;
  vendor: string;
  sku: string;
  product: string;
  manufacturer?: string;
  quantity: number;
  unitPrice: number;
  location?: string;
}

/** What the price check found for one product. */
export interface PriceFinding {
  /** The identical product (same manufacturer, same pack) at another seller. */
  sameProduct?: { vendor: string; price: number; url?: string };
  /** A cheaper equivalent from a different manufacturer. */
  substitute?: { name: string; vendor: string; price: number; url?: string; why: string };
  note?: string;
}

export interface ProductLine {
  key: string;
  product: string;
  manufacturer?: string;
  vendor: string;
  sku: string;
  /** Most recent unit price paid. */
  paid: number;
  /** Change between the first and the most recent price paid, as a fraction. */
  priceChange: number;
  quantity: number;
  /** Units on the most recent order: the default quantity when reordering. */
  lastQuantity: number;
  spend: number;
  annualQuantity: number;
  annualSpend: number;
  checked: boolean;
  finding?: PriceFinding;
  /** Yearly saving from buying the same product at the best price found. */
  saving: number;
  /** Yearly saving from switching to the substitute, when that beats the same-product price. */
  substituteSaving: number;
}

export interface SavingsReport {
  lines: ProductLine[];
  annualSpend: number;
  /** Annual spend on the products that have been price-checked. */
  checkedSpend: number;
  saving: number;
  /** Saving if every cheaper substitute is also accepted. */
  maxSaving: number;
  checkedCount: number;
  periodDays: number;
  byVendor: { name: string; spend: number }[];
  byLocation: { name: string; spend: number }[];
  byMonth: { month: string; spend: number }[];
}

export const productKey = (p: Pick<Purchase, "vendor" | "sku" | "product">) =>
  `${p.vendor}|${p.sku || p.product}`.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Reads an order-history export.
 * Columns: date, vendor, product, quantity, unit_price (required), plus sku, manufacturer, location.
 */
export function parsePurchases(text: string): Purchase[] {
  const rows = parseCsv(text);
  const header = rows[0]?.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_")) ?? [];
  for (const required of ["date", "vendor", "product", "quantity", "unit_price"]) {
    if (!header.includes(required)) throw new Error(`The order history is missing the "${required}" column.`);
  }
  return rows.slice(1).map((cells, index) => {
    const r = Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? "").trim()]));
    const quantity = Number(r.quantity);
    const unitPrice = Number(r.unit_price.replace(/[$,]/g, ""));
    if (!r.product || !r.vendor || !(quantity > 0) || !(unitPrice >= 0) || Number.isNaN(new Date(r.date).getTime())) {
      throw new Error(`Row ${index + 2} of the order history has a missing or invalid date, vendor, product, quantity or unit price.`);
    }
    return {
      date: new Date(r.date).toISOString().slice(0, 10),
      vendor: r.vendor,
      sku: r.sku ?? "",
      product: r.product,
      manufacturer: r.manufacturer || undefined,
      quantity,
      unitPrice,
      location: r.location || undefined,
    };
  });
}

const round = (value: number) => Math.round(value * 100) / 100;

function totals(purchases: Purchase[], pick: (p: Purchase) => string | undefined) {
  const map = new Map<string, number>();
  for (const p of purchases) {
    const name = pick(p);
    if (name) map.set(name, (map.get(name) ?? 0) + p.quantity * p.unitPrice);
  }
  return [...map.entries()].map(([name, spend]) => ({ name, spend: round(spend) })).sort((a, b) => b.spend - a.spend);
}

/**
 * Turns order history plus price-check findings into the savings report. Quantities are scaled to
 * a year from the period the history covers, and a saving only counts when the price found is
 * below the most recent price paid.
 */
export function buildReport(purchases: Purchase[], findings: Map<string, PriceFinding>, now = new Date()): SavingsReport {
  const sorted = [...purchases].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0] ? new Date(sorted[0].date) : now;
  // At least 90 days, so a single recent order isn't multiplied into an absurd yearly figure.
  const periodDays = Math.max(90, Math.ceil((now.getTime() - first.getTime()) / 86_400_000));
  const perYear = 365 / periodDays;

  const groups = new Map<string, Purchase[]>();
  for (const p of sorted) groups.set(productKey(p), [...(groups.get(productKey(p)) ?? []), p]);

  const lines: ProductLine[] = [...groups.entries()].map(([key, list]) => {
    const last = list.at(-1)!;
    const quantity = list.reduce((sum, p) => sum + p.quantity, 0);
    const annualQuantity = quantity * perYear;
    const finding = findings.get(key);
    const same = finding?.sameProduct && finding.sameProduct.price < last.unitPrice ? finding.sameProduct.price : undefined;
    const sub = finding?.substitute && finding.substitute.price < (same ?? last.unitPrice) ? finding.substitute.price : undefined;
    return {
      key,
      product: last.product,
      manufacturer: last.manufacturer,
      vendor: last.vendor,
      sku: last.sku,
      paid: last.unitPrice,
      priceChange: list[0].unitPrice > 0 ? last.unitPrice / list[0].unitPrice - 1 : 0,
      quantity,
      lastQuantity: last.quantity,
      spend: round(list.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0)),
      annualQuantity,
      annualSpend: round(last.unitPrice * annualQuantity),
      checked: findings.has(key),
      finding,
      saving: same !== undefined ? round((last.unitPrice - same) * annualQuantity) : 0,
      substituteSaving: sub !== undefined ? round((last.unitPrice - sub) * annualQuantity) : 0,
    };
  });
  lines.sort((a, b) => b.annualSpend - a.annualSpend);

  const sum = (values: number[]) => round(values.reduce((a, b) => a + b, 0));
  const months = new Map<string, number>();
  for (const p of sorted) months.set(p.date.slice(0, 7), (months.get(p.date.slice(0, 7)) ?? 0) + p.quantity * p.unitPrice);

  return {
    lines,
    annualSpend: sum(lines.map((l) => l.annualSpend)),
    checkedSpend: sum(lines.filter((l) => l.checked).map((l) => l.annualSpend)),
    saving: sum(lines.map((l) => l.saving)),
    maxSaving: sum(lines.map((l) => Math.max(l.saving, l.substituteSaving))),
    checkedCount: lines.filter((l) => l.checked).length,
    periodDays,
    byVendor: totals(sorted, (p) => p.vendor),
    byLocation: totals(sorted, (p) => p.location),
    byMonth: [...months.entries()].map(([month, spend]) => ({ month, spend: round(spend) })),
  };
}
