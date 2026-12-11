import { NextRequest, NextResponse } from "next/server";
import { articleForPrompt, loadArticle, normaliseWorkId } from "@/lib/article/work";
import { ASK_MODEL, callClaude } from "@/lib/ai/claude";
import { CHECK_SYSTEM, sanitiseHistory, TUTOR_SYSTEM } from "@/lib/ai/prompts";
import { aiGuard } from "@/lib/ai/guard";
import { askDailyLimit } from "@/lib/upstash";

export const maxDuration = 60;

// "Ask this article" (mode "ask") and "Describe or argue?" (mode "check").
// The browser keeps the conversation and sends it back each time; the server
// adds the article itself, so a student can only ask about a real article.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const id = normaliseWorkId(body?.id);
  if (!id) return NextResponse.json({ error: "Unknown article." }, { status: 400 });
  const mode = body?.mode === "check" ? "check" : "ask";
  const messages = sanitiseHistory(body?.messages);
  if (!messages) return NextResponse.json({ error: "Type a question first." }, { status: 400 });

  const blocked = await aiGuard(req, askDailyLimit);
  if (blocked) return blocked;

  const article = await loadArticle(id).catch(() => null);
  if (!article) {
    return NextResponse.json({ error: "Could not load this article. Please try again shortly." }, { status: 502 });
  }

  try {
    const { text } = await callClaude({
      model: ASK_MODEL,
      maxTokens: 6000,
      effort: "low",
      system: mode === "check" ? CHECK_SYSTEM : TUTOR_SYSTEM,
      article: articleForPrompt(article),
      // A check is a single, fresh diagnosis of the latest passage.
      messages: mode === "check" ? messages.slice(-1) : messages,
    });
    return NextResponse.json({
      reply: text || "Sorry, no answer came back. Please try again.",
      basis: article.basis,
      source: article.fullTextSource,
      repositoryUrl: article.repositoryUrl,
    });
  } catch (error) {
    console.error("[api/ask]", error);
    return NextResponse.json({ error: "The AI service is busy. Please try again shortly." }, { status: 502 });
  }
}
