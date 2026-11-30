import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { PriceFinding, ProductLine } from "./savings.js";

const Offer = z.object({
  vendor: z.string().describe("The seller's name"),
  price: z.number().positive().describe("US dollars for the same pack size as the product row, exactly as shown on the page"),
  url: z.string().describe("The page the price was seen on"),
});

const Findings = z.object({
  products: z.array(
    z.object({
      id: z.number().int().describe("The id of the product row this is for"),
      sameProduct: Offer.optional().describe("Lowest price found for the identical product: same manufacturer, same item, same pack size"),
      substitute: Offer.extend({
        name: z.string().describe("Manufacturer and product name of the alternative"),
        why: z.string().describe("One line: why it is equivalent, and any difference the buyer should know"),
      })
        .optional()
        .describe("A cheaper equivalent from another manufacturer, only if clinically interchangeable for routine use"),
      note: z.string().optional().describe("One short sentence, under 25 words, shown in a table cell: why nothing cheaper was found, or what the buyer must check (login needed, pack size, SKU mismatch)"),
    }),
  ),
});

const SYSTEM = `You check what a dental practice pays for supplies against prices available elsewhere.

For each product row you are given the product, manufacturer, pack size, the vendor they buy from and the unit price they last paid. Search the web for the current price of that product at other US dental and medical suppliers and marketplaces that sell to practices.

Report two things per product, each only when you actually saw it on a page:
- sameProduct: the lowest price for the identical item in the identical pack size. If the pack differs, convert to the row's pack size only when the arithmetic is exact, and say so in the note; otherwise leave it out.
- substitute: a cheaper product from a different manufacturer that a practice could use in its place. Be conservative. Gloves, masks, pouches, wipes and other commodities usually have true equivalents. Anesthetics, restoratives and impression materials are a clinical choice: only suggest one when it is the same formulation, and say plainly that the dentist should decide.

Accuracy matters more than coverage: the practice will act on these numbers. Never estimate, average or recall a price from memory. Many dental distributors hide prices behind a login; if you cannot see a price, say that in the note and move on. Do not report an offer that is more expensive than what they pay now.

When you have looked at every row, call report_prices once with one entry per row.`;

// Same gateway handling as the assistant: see assistant.ts.
const DIRECT_ONLY = process.env.ANTHROPIC_BASE_URL ? { thread: false as const } : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

/** Looks up current prices for a small batch of products. Returns findings keyed by product key. */
export async function checkPrices(lines: ProductLine[], client = new Anthropic()): Promise<Map<string, PriceFinding>> {
  let reported: z.infer<typeof Findings> | undefined;
  const rows = lines.map((l, id) => ({
    id,
    product: l.product,
    manufacturer: l.manufacturer,
    manufacturerOrVendorSku: l.sku || undefined,
    currentVendor: l.vendor,
    unitPricePaid: l.paid,
  }));

  await client.beta.messages.toolRunner({
    model: process.env.ASSISTANT_MODEL ?? "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium" },
    ...DIRECT_ONLY,
    system: SYSTEM,
    max_iterations: 12,
    tools: [
      betaZodTool({
        name: "report_prices",
        description: "Record the price findings. Call once, with an entry for every product row.",
        inputSchema: Findings,
        run: (args) => {
          reported = args;
          return "Recorded.";
        },
      }),
      { type: "web_search_20260209" as const, name: "web_search" as const, max_uses: Math.min(20, 3 * lines.length + 2) },
    ],
    messages: [{ role: "user", content: `Product rows:\n${JSON.stringify(rows, null, 1)}` }],
  });

  if (!reported) throw new Error("The price check finished without reporting any prices.");
  const findings = new Map<string, PriceFinding>();
  for (const entry of reported.products) {
    const line = lines[entry.id];
    if (!line) continue;
    const https = (url: string) => (/^https?:\/\//.test(url) ? url : undefined);
    findings.set(line.key, {
      sameProduct: entry.sameProduct && { ...entry.sameProduct, url: https(entry.sameProduct.url) },
      substitute: entry.substitute && { ...entry.substitute, url: https(entry.substitute.url) },
      note: entry.note,
    });
  }
  // A row the model skipped is still marked as checked, so it is not retried forever.
  for (const line of lines) if (!findings.has(line.key)) findings.set(line.key, { note: "No price found." });
  return findings;
}
