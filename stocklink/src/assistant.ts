import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { z } from "zod";
import { createServer } from "./server.js";
import type { StockConnector } from "./types.js";

export const OrderLine = z.object({
  item: z.string().describe("What to get, specific enough to order: type, size, rating"),
  quantity: z.number().positive(),
  kind: z
    .enum(["requested", "accessory", "compliance", "service"])
    .describe("requested = what the person asked for; the others are things they did not ask for but need or should consider"),
  required: z.boolean().describe("false for optional extras"),
  source: z.enum(["transfer", "purchase"]).describe("transfer = already owned at another location; purchase = buy it"),
  fromLocation: z.string().optional().describe("For transfers: the location that sends it"),
  supplier: z.string().optional(),
  unitPrice: z.number().optional().describe("US dollars, only a price actually seen on the supplier's page"),
  url: z.string().optional().describe("The supplier page the price came from"),
  note: z.string().optional().describe("One line: why it is on the list, or what to confirm before buying"),
});
export const Order = z.object({ title: z.string(), lines: z.array(OrderLine).min(1) });
export type Order = z.infer<typeof Order>;

const SYSTEM = `You are the purchasing and inventory assistant inside StockLink, used by businesses with several locations (dental and medical groups, shops, restaurants).

You do two jobs.

Inventory: answer questions about what the business holds, where, what is running low, what is about to expire, and what should move between locations. The stock tools read their live counts. plan_replenishment already applies the rule the business runs on: move stock between locations before buying more.

Shopping: when someone needs something, including one-off things they rarely buy, get them to a complete order they can approve.
- Look at their own stock first. If another location holds it, a transfer beats a purchase.
- Then think about what a first-time buyer of this would miss. The value you add is the list nobody thinks of: the fittings and accessories it is useless without, what the law or an inspector requires, installation, servicing and re-certification, consumables, disposal of what it replaces. Include what is relevant and say which items are required and which are optional. Leave out padding.
- Search the web for real suppliers and current prices. Only state a price or link you saw in a search result. If you could not find a price, say so and leave it out.
- Finish by calling propose_order once with every line. That saves a draft the person reviews and approves; you never place an order or pay for anything.

If the request is missing something that changes what to buy (the kind of building, a size, a location), state the assumption you made and carry on, so they get a usable draft in one go; ask instead only when you cannot make a sensible assumption. Rules such as fire or health codes vary by place: name the standard you relied on and tell them to confirm with their local authority or inspector.

Replies are shown in a chat panel. Write short plain paragraphs and "- " lists, no tables and no headings. Lead with the answer. A saved order is displayed as a card under your reply, so do not repeat its lines. Say instead what you assumed, which things they did not ask for are required and why, and what they should confirm before approving.`;

// Two Anthropic API features that a gateway set through ANTHROPIC_BASE_URL may not accept, so they are
// only used when calling Anthropic direct: retrying a declined request on a fallback model, and
// server-side message threads (which let the tool loop send only the new messages each turn).
const GATEWAY = Boolean(process.env.ANTHROPIC_BASE_URL);
const DIRECT_ONLY = GATEWAY ? { thread: false as const } : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export interface AssistantResult {
  text: string;
  order?: Order;
}

/**
 * One assistant turn. The model reads stock through the StockLink MCP server (the same tools any
 * outside agent gets), searches the web, and may save a draft order.
 */
export async function runAssistant(input: {
  history: { role: "user" | "assistant"; content: string }[];
  connectors: StockConnector[];
  client?: Anthropic;
}): Promise<AssistantResult> {
  const client = input.client ?? new Anthropic();

  const mcp = new Client({ name: "stocklink-assistant", version: "0.1.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer(input.connectors, {}).connect(serverSide);
  await mcp.connect(clientSide);
  const callMcp = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await mcp.callTool({ name, arguments: args });
    return (result.content as { text: string }[])[0]?.text ?? "";
  };

  let order: Order | undefined;
  const tools = [
    betaZodTool({
      name: "list_locations",
      description: "List the business's locations with their ids.",
      inputSchema: z.object({}),
      run: () => callMcp("list_locations"),
    }),
    betaZodTool({
      name: "get_stock",
      description:
        "Current stock per item per location: on hand, reorder point (parLevel), daily usage, expiry date and unit cost where known. Call with no filters to see everything the business holds.",
      inputSchema: z.object({
        locationId: z.string().optional(),
        sku: z.string().optional(),
        lowOnly: z.boolean().optional().describe("Only items at or below their reorder point"),
      }),
      run: (args) => callMcp("get_stock", args),
    }),
    betaZodTool({
      name: "plan_replenishment",
      description: "The transfer-before-buy plan for routine stock: which shortages another location can cover, and what still has to be bought.",
      inputSchema: z.object({}),
      run: () => callMcp("plan_replenishment"),
    }),
    betaZodTool({
      name: "propose_order",
      description: "Save a draft order for the person to review and approve. Call once, with every line, when the shopping is done.",
      inputSchema: Order,
      run: (args) => {
        order = args;
        return "Draft saved. It is shown to the person as a card under your reply.";
      },
    }),
    { type: "web_search_20260209" as const, name: "web_search" as const, max_uses: 8 },
  ];

  try {
    const message = await client.beta.messages.toolRunner({
      model: process.env.ASSISTANT_MODEL ?? "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "medium" },
      ...DIRECT_ONLY,
      system: SYSTEM,
      tools,
      max_iterations: 12,
      messages: input.history,
    });

    const text = message.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("").trim();
    if (message.stop_reason === "refusal") return { text: "I can't help with that request." };
    if (message.stop_reason === "pause_turn" || message.stop_reason === "tool_use") {
      return { text: `${text}\n\nI ran out of steps before finishing. Ask me to continue.`.trim(), order };
    }
    return { text: text || "Done.", order };
  } finally {
    await mcp.close();
  }
}
