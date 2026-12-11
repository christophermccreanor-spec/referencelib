import { recordSpend, Usage } from "@/lib/ai/budget";

// Minimal client for the Anthropic Messages API, using fetch so no SDK is
// needed. Every successful call is costed and added to the monthly total.

export const INSIGHTS_MODEL = process.env.AI_INSIGHTS_MODEL || "claude-haiku-5-5";
// The tutor moved from Sonnet 5.5 to Haiku 5.5 on 11 December 2026 after a
// side-by-side test on the same article and questions: Haiku matched
// Sonnet on accuracy, page references, context checks, refusing to write
// assignment text and the Describe or argue? verdict, at about a twentieth
// of the cost and slightly faster.
export const ASK_MODEL = process.env.AI_ASK_MODEL || "claude-haiku-5-5";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ClaudeRequest {
  model: string;
  maxTokens: number;
  // Instructions, sent as the first system block.
  system: string;
  // The article, sent as a second system block marked for prompt caching,
  // so follow-up questions about the same article cost about a twentieth
  // as much (cache reads are billed at a fraction of normal input).
  article: string;
  messages: ChatMessage[];
  // How much the model thinks before answering. The 5.5 models think by
  // default, and thinking counts toward maxTokens (platform.claude.com,
  // Sonnet 5.5 and Haiku 5.5 migration guides). Found in the live test on
  // 11 December 2026: with maxTokens 2000 and no effort set, Haiku spent the
  // whole allowance thinking and returned no text.
  effort: "low" | "medium" | "high";
}

export class ClaudeError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function callClaude(req: ClaudeRequest): Promise<{ text: string; usage: Usage }> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new ClaudeError("No API key", 503);

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: req.model,
      max_tokens: req.maxTokens,
      // No temperature: the Claude 5.5 models reject it as deprecated
      // ("`temperature` is deprecated for this model"), found in the live
      // test on 11 December 2026.
      system: [
        { type: "text", text: req.system },
        { type: "text", text: req.article, cache_control: { type: "ephemeral" } },
      ],
      messages: req.messages,
      output_config: { effort: req.effort },
    }),
    signal: AbortSignal.timeout(50000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[ai/claude]", res.status, detail.slice(0, 500));
    throw new ClaudeError(`Anthropic API error ${res.status}`, res.status);
  }

  const data = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: Usage; stop_reason?: string };
  if (data.stop_reason === "max_tokens") console.warn("[ai/claude] reply cut off at max_tokens", req.model);
  const usage = data.usage ?? {};
  await recordSpend(req.model, usage);
  const text = (data.content ?? [])
    .filter((b) => b.type === "text" && b.text)
    .map((b) => b.text)
    .join("\n")
    .trim();
  return { text, usage };
}
