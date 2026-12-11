import { NextRequest, NextResponse } from "next/server";
import { loadArticle, loadRelated, normaliseWorkId } from "@/lib/article/work";
import { budgetState } from "@/lib/ai/budget";

export const maxDuration = 60;

// What the AI reading tools will be working from (full text or abstract
// only), whether they are available this month, and OpenAlex's related
// works for "More like this". No AI call, no cost.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const id = normaliseWorkId(body?.id);
  if (!id) return NextResponse.json({ error: "Unknown article." }, { status: 400 });

  const article = await loadArticle(id).catch(() => null);
  if (!article) {
    return NextResponse.json({ error: "Could not load this article's details. Please try again shortly." }, { status: 502 });
  }
  const related = body?.related ? await loadRelated(article.relatedIds).catch(() => []) : undefined;
  return NextResponse.json({
    id,
    basis: article.basis,
    source: article.fullTextSource,
    repositoryUrl: article.repositoryUrl,
    pageCount: article.pageCount,
    truncated: article.truncated,
    aiState: await budgetState(),
    related,
  });
}
