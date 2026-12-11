import { NextRequest, NextResponse } from "next/server";
import { articleForPrompt, loadArticle, normaliseWorkId } from "@/lib/article/work";
import { callClaude, INSIGHTS_MODEL } from "@/lib/ai/claude";
import { INSIGHTS_SYSTEM, InsightsCard, parseInsights } from "@/lib/ai/prompts";
import { aiGuard } from "@/lib/ai/guard";
import { getCached, insightsDailyLimit, setCached } from "@/lib/upstash";

export const maxDuration = 60;

interface InsightsPayload {
  card: InsightsCard;
  basis: "full-text" | "abstract";
  // "core" when the text came from a repository copy found through CORE.
  source?: "openalex" | "core" | null;
  repositoryUrl?: string | null;
  generatedAt: string;
}

// One critical reading card per article, generated once and stored, so
// every student sees the same card and the cost is paid once per article.
// (EBSCO's AI Insights regenerate on every request and are "not
// reproducible"; this is deliberately the opposite.)
const CACHE_VERSION = "v1";
const NINETY_DAYS = 60 * 60 * 24 * 90;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const id = normaliseWorkId(body?.id);
  if (!id) return NextResponse.json({ error: "Unknown article." }, { status: 400 });

  const cacheKey = `referencelib:insights:${CACHE_VERSION}:${id}`;
  const cached = await getCached<InsightsPayload>(cacheKey);
  if (cached) return NextResponse.json(cached);

  const blocked = await aiGuard(req, insightsDailyLimit);
  if (blocked) return blocked;

  const article = await loadArticle(id).catch(() => null);
  if (!article) {
    return NextResponse.json({ error: "Could not load this article. Please try again shortly." }, { status: 502 });
  }
  if (article.basis === "none") {
    return NextResponse.json(
      { error: "There is no abstract or free full text for this article, so there is nothing for a reading card to work from." },
      { status: 422 }
    );
  }

  try {
    const { text } = await callClaude({
      model: INSIGHTS_MODEL,
      maxTokens: 8000,
      effort: "low",
      system: INSIGHTS_SYSTEM,
      article: articleForPrompt(article),
      messages: [{ role: "user", content: "Write the critical reading card for this article as JSON." }],
    });
    const card = parseInsights(text);
    if (!card) {
      console.error("[api/insights] unparseable reply", text.slice(0, 300));
      return NextResponse.json({ error: "The reading card could not be produced this time. Please try again." }, { status: 502 });
    }
    const payload: InsightsPayload = {
      card,
      basis: article.basis,
      source: article.fullTextSource,
      repositoryUrl: article.repositoryUrl,
      generatedAt: new Date().toISOString(),
    };
    await setCached(cacheKey, payload, NINETY_DAYS);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[api/insights]", error);
    return NextResponse.json({ error: "The AI service is busy. Please try again shortly." }, { status: 502 });
  }
}
