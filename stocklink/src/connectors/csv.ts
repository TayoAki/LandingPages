import { readFile } from "node:fs/promises";
import type { Location, StockConnector, StockLevel } from "../types.js";

/**
 * Reads stock from a spreadsheet export. This is the connector for dental and medical groups,
 * whose supply counts usually live in a sheet rather than in a system with an API.
 *
 * Columns: location, sku, name, on_hand, par_level, target_level, daily_usage, expires_at, unit_cost
 * (the first four are required).
 */
export class CsvConnector implements StockConnector {
  /** Takes either a file to read or the CSV text itself (an uploaded sheet). */
  constructor(
    private readonly input: { path: string } | { text: string },
    readonly source = "csv",
  ) {}

  private async rows(): Promise<Record<string, string>[]> {
    const lines = parseCsv("text" in this.input ? this.input.text : await readFile(this.input.path, "utf8"));
    const header = lines[0]?.map((h) => h.trim().toLowerCase()) ?? [];
    for (const required of ["location", "sku", "name", "on_hand"]) {
      if (!header.includes(required)) throw new Error(`The stock sheet is missing the "${required}" column.`);
    }
    return lines.slice(1).map((cells) => Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? "").trim()])));
  }

  private id(locationName: string) {
    return `${this.source}:${locationName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  }

  async listLocations(): Promise<Location[]> {
    const names = [...new Set((await this.rows()).map((r) => r.location))];
    return names.map((name) => ({ id: this.id(name), name, source: this.source }));
  }

  async getStock(): Promise<StockLevel[]> {
    const number = (value: string | undefined) => (value ? Number(value) : undefined);
    return (await this.rows()).map((r) => ({
      locationId: this.id(r.location),
      sku: r.sku,
      name: r.name,
      onHand: Number(r.on_hand),
      parLevel: number(r.par_level),
      targetLevel: number(r.target_level),
      dailyUsage: number(r.daily_usage),
      expiresAt: r.expires_at || undefined,
      unitCost: number(r.unit_cost),
    }));
  }
}

/** Minimal CSV parser: handles quoted cells, doubled quotes and commas inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x !== "")) rows.push(row);
      (row = []), (cell = "");
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}
