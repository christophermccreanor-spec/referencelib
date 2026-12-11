import { redis } from "@/lib/upstash";

// Site-wide monthly AI spending cap (added 10 December 2026). Every AI call
// is costed from the token counts Anthropic returns and added to a running
// total for the calendar month (UTC). Once the total reaches the cap, the AI
// tools pause until the 1st of the next month; everything else on the site
// keeps working. Students never pay anything: this is the most Christopher's
// own Anthropic account can be charged by ReferenceLib in one month.
//
// As a second, independent safeguard, set a matching monthly spend limit in
// the Anthropic Console (Settings > Limits), so the cap holds even if this
// code were ever bypassed.

// US$10 from 11 December 2026 (was 25), when the tutor moved to Haiku.
export const MONTHLY_BUDGET_USD = Number(process.env.AI_MONTHLY_BUDGET_USD) || 10;

// USD per million tokens, from platform.claude.com/docs/en/about-claude/pricing
// (checked 10 December 2026). Update here if Anthropic changes its prices.
interface Price {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}
const PRICES: Record<string, { standard: Price; long?: Price; longFrom?: number }> = {
  "claude-haiku-5-5": {
    standard: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
    long: { input: 0.5, output: 2.5, cacheWrite: 0.625, cacheRead: 0.05 },
    longFrom: 100_000,
  },
  "claude-sonnet-5-5": { standard: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 } },
};
// Unknown models are costed at the highest listed rate, so a model change
// can only make the cap stricter, never looser.
const FALLBACK: Price = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 };

export interface Usage {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
}

export function costUsd(model: string, usage: Usage): number {
  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const write = usage.cache_creation_input_tokens ?? 0;
  const read = usage.cache_read_input_tokens ?? 0;
  const entry = PRICES[model];
  let price = entry?.standard ?? FALLBACK;
  if (entry?.long && entry.longFrom && input + write + read > entry.longFrom) price = entry.long;
  return (input * price.input + output * price.output + write * price.cacheWrite + read * price.cacheRead) / 1_000_000;
}

function monthKey(now = new Date()): string {
  return `referencelib:ai:spend:${now.toISOString().slice(0, 7)}`;
}

// Stored in millionths of a dollar so Redis can add whole numbers.
export async function spentThisMonthUsd(): Promise<number> {
  if (!redis) return 0;
  const micro = await redis.get<number>(monthKey()).catch(() => null);
  return (Number(micro) || 0) / 1_000_000;
}

export type BudgetState = "ok" | "exhausted" | "unavailable";

// Fails closed in production: without Redis the spend cannot be counted, so
// the AI stays off rather than run without a cap.
export async function budgetState(): Promise<BudgetState> {
  if (!process.env.ANTHROPIC_API_KEY) return "unavailable";
  if (!redis) return process.env.NODE_ENV === "production" ? "unavailable" : "ok";
  return (await spentThisMonthUsd()) >= MONTHLY_BUDGET_USD ? "exhausted" : "ok";
}

export async function recordSpend(model: string, usage: Usage): Promise<void> {
  if (!redis) return;
  const micro = Math.ceil(costUsd(model, usage) * 1_000_000);
  if (micro <= 0) return;
  const key = monthKey();
  try {
    await redis.incrby(key, micro);
    await redis.expire(key, 60 * 60 * 24 * 40);
  } catch (error) {
    console.error("[ai/budget] could not record spend", error);
  }
}

export const BUDGET_MESSAGES: Record<Exclude<BudgetState, "ok">, string> = {
  exhausted:
    "The AI reading tools have reached this month's limit and will be back on the 1st. Everything else on ReferenceLib still works, and the article itself is always there to read.",
  unavailable: "The AI reading tools are not switched on at the moment. Everything else on ReferenceLib still works.",
};
