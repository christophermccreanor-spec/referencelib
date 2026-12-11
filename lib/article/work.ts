import { EvidenceCardData } from "@/lib/types";
import { OpenAlexWork, selectFullTextUrl, toEvidenceCard } from "@/lib/sources/openalex";
import { getCached, setCached } from "@/lib/upstash";
import { extractPdfPages } from "@/lib/article/pdf";
import { findCoreCopy } from "@/lib/sources/core";

// Everything the AI reading tools need about one article, loaded on the
// server from OpenAlex by the article's OpenAlex ID. The browser only ever
// sends that ID, never article text, so the AI can only be asked about real
// articles from the index, not about pasted material.

const OPENALEX_WORK = "https://api.openalex.org/works";

// Keeps every request to Haiku under its 100K-token price tier and keeps
// Sonnet questions affordable. About 30,000 to 40,000 tokens, which covers
// the whole of a typical journal article.
export const MAX_ARTICLE_CHARS = 140_000;

export type ArticleBasis = "full-text" | "abstract" | "none";

export interface ArticleContent {
  card: EvidenceCardData;
  abstract: string | null;
  // Full text with "[PDF page N]" markers, or null when no free PDF could
  // be read.
  fullText: string | null;
  basis: ArticleBasis;
  // Where the full text came from: the free copy OpenAlex lists, or a
  // repository copy found through CORE (null when only the abstract).
  fullTextSource: "openalex" | "core" | null;
  // CORE's page for a repository copy, shown to students: for a paywalled
  // article this is a free, legal way to read it.
  repositoryUrl: string | null;
  // False when the text has no [PDF page N] markers (CORE's own text).
  hasPageNumbers: boolean;
  pageCount: number | null;
  truncated: boolean;
  relatedIds: string[];
}

// OpenAlex IDs look like W2741809807, optionally as a full URL.
export function normaliseWorkId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const match = raw.trim().match(/(?:openalex\.org\/)?(W\d{3,12})$/i);
  return match ? match[1].toUpperCase() : null;
}

// OpenAlex stores abstracts as word -> positions, for copyright reasons.
export function rebuildAbstract(index: Record<string, number[]> | null | undefined): string | null {
  if (!index) return null;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const p of positions) words[p] = word;
  }
  const text = words.filter((w) => w !== undefined).join(" ").replace(/\s+/g, " ").trim();
  return text.length >= 40 ? text : null;
}

function authHeaders(): URLSearchParams {
  const params = new URLSearchParams();
  const apiKey = process.env.OPENALEX_API_KEY;
  if (apiKey) params.set("api_key", apiKey);
  return params;
}

export async function fetchWork(id: string): Promise<OpenAlexWork | null> {
  const res = await fetch(`${OPENALEX_WORK}/${id}?${authHeaders().toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  return (await res.json().catch(() => null)) as OpenAlexWork | null;
}

// Only a real PDF is read. A publisher landing page is HTML, often behind a
// cookie wall, and is left alone: the AI then works from the abstract and
// says so.
async function readFreePdf(work: OpenAlexWork): Promise<{ text: string; pages: number; truncated: boolean } | null> {
  const url = selectFullTextUrl(work);
  if (!url) return null;
  const res = await fetch(url, {
    headers: { Accept: "application/pdf", "User-Agent": "ReferenceLib/1.0 (+https://www.referencelib.com)" },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > 20_000_000) return null;
  const buffer = new Uint8Array(await res.arrayBuffer().catch(() => new ArrayBuffer(0)));
  // "%PDF" magic bytes: content-type headers are unreliable on repositories.
  if (buffer.length < 1000 || String.fromCharCode(...buffer.slice(0, 4)) !== "%PDF") return null;
  const pages = await extractPdfPages(buffer).catch(() => null);
  if (!pages || pages.join("").trim().length < 2000) return null;
  // Found in the live test on 11 December 2026: OpenAlex's free-PDF link for
  // a psychological safety study pointed to an unrelated paper on the legal
  // philosophy of international sanctions. A PDF whose opening pages do not
  // contain the article's title is not used; the tools fall back to the
  // abstract instead of describing the wrong paper.
  if (!pdfMatchesTitle(pages, work.title ?? "")) {
    console.warn("[article] free PDF does not match its record, using abstract", work.id, url);
    return null;
  }
  return joinPages(pages);
}

function titleWords(text: string): string[] {
  return (text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{4,}/g) ?? []).filter(
    (w) => !["with", "from", "their", "that", "this", "into", "among", "between", "through", "study", "role"].includes(w)
  );
}

// True when most of the title's distinctive words appear in the first two
// pages, where every journal article prints its title.
export function pdfMatchesTitle(pages: string[], title: string): boolean {
  const wanted = Array.from(new Set(titleWords(title)));
  if (wanted.length === 0) return true;
  const opening = new Set(titleWords(pages.slice(0, 2).join(" ")));
  const found = wanted.filter((w) => opening.has(w)).length;
  return found / wanted.length >= 0.7;
}

export function joinPages(pages: string[]): { text: string; pages: number; truncated: boolean } {
  let text = "";
  let truncated = false;
  for (let i = 0; i < pages.length; i++) {
    const chunk = `\n\n[PDF page ${i + 1}]\n${pages[i].replace(/[ \t]+/g, " ").trim()}`;
    if (text.length + chunk.length > MAX_ARTICLE_CHARS) {
      truncated = true;
      break;
    }
    text += chunk;
  }
  return { text: text.trim(), pages: pages.length, truncated };
}

// v2: articles cached before the PDF title check (11 December 2026) may
// hold the text of the wrong paper.
const CACHE_VERSION = "v3"; // v3: CORE fallback and source fields (11 December 2026)

// Cached for a week so a conversation of several questions about one article
// fetches and reads its PDF once.
export async function loadArticle(id: string): Promise<ArticleContent | null> {
  const cacheKey = `referencelib:article:${CACHE_VERSION}:${id}`;
  const cached = await getCached<ArticleContent>(cacheKey);
  if (cached) return cached;

  const work = await fetchWork(id);
  if (!work || !work.title) return null;

  const abstract = rebuildAbstract(work.abstract_inverted_index);
  let pdf = await readFreePdf(work).catch(() => null);
  let source: ArticleContent["fullTextSource"] = pdf ? "openalex" : null;
  let repositoryUrl: string | null = null;
  let hasPageNumbers = Boolean(pdf);

  // Second route: a repository copy through CORE, for articles whose listed
  // free copy is missing, blocked or the wrong paper.
  const doi = work.doi ? work.doi.replace("https://doi.org/", "") : null;
  if (!pdf && doi) {
    const copy = await findCoreCopy(doi, (pages) => pdfMatchesTitle(pages, work.title ?? "")).catch(() => null);
    if (copy) {
      repositoryUrl = copy.url || null;
      source = "core";
      if (copy.pages) {
        pdf = joinPages(copy.pages);
        hasPageNumbers = true;
      } else if (copy.plainText) {
        const text = copy.plainText.slice(0, MAX_ARTICLE_CHARS);
        pdf = { text, pages: 0, truncated: copy.plainText.length > MAX_ARTICLE_CHARS };
        hasPageNumbers = false;
      }
    }
  }

  const content: ArticleContent = {
    card: toEvidenceCard(work),
    abstract,
    fullText: pdf?.text ?? null,
    basis: pdf ? "full-text" : abstract ? "abstract" : "none",
    fullTextSource: source,
    repositoryUrl,
    hasPageNumbers,
    pageCount: pdf?.pages || null,
    truncated: pdf?.truncated ?? false,
    relatedIds: (work.related_works ?? []).map((r) => normaliseWorkId(r)).filter((r): r is string => Boolean(r)),
  };
  await setCached(cacheKey, content, 60 * 60 * 24 * 7);
  return content;
}

// "More like this": OpenAlex's own related-works list, no AI and no cost.
export async function loadRelated(ids: string[]): Promise<EvidenceCardData[]> {
  if (ids.length === 0) return [];
  const params = authHeaders();
  params.set("filter", `ids.openalex:${ids.slice(0, 10).join("|")}`);
  params.set("per_page", "10");
  const res = await fetch(`${OPENALEX_WORK}?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res || !res.ok) return [];
  const data = (await res.json().catch(() => null)) as { results?: OpenAlexWork[] } | null;
  const cards = (data?.results ?? []).filter((w) => w.title && w.type !== "dissertation").map(toEvidenceCard);
  // Free ones first, newest first within each group.
  return cards
    .filter((c) => !c.isPreprint)
    .sort((a, b) => Number(Boolean(b.fullTextUrl)) - Number(Boolean(a.fullTextUrl)) || (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 5);
}

// The article as the AI sees it. Labels make the basis explicit so the
// model never claims to have read what it was not given.
export function articleForPrompt(a: ArticleContent): string {
  const c = a.card;
  const head = [
    `Title: ${c.title}`,
    `Authors: ${c.authors.join(", ") || "unknown"}`,
    `Year: ${c.year ?? "unknown"}`,
    `Journal: ${c.journal ?? "unknown"}`,
    c.page ? `Published page range: ${c.page}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  if (a.basis === "full-text") {
    const where =
      a.fullTextSource === "core" ? "a repository copy found through CORE (it may be the authors' accepted manuscript, not the final published version)" : "the free PDF";
    const pagesNote = a.hasPageNumbers
      ? ""
      : " This text has no page markers: refer to sections (for example Method, Results, Limitations), never to page numbers.";
    return `${head}\n\nYou have the FULL TEXT, read from ${where}.${pagesNote}${
      a.truncated ? " It was long, so it is cut off near the end." : ""
    }\n\n${a.abstract ? `Abstract:\n${a.abstract}\n\n` : ""}Full text:\n${a.fullText}`;
  }
  if (a.basis === "abstract") {
    return `${head}\n\nYou have ONLY THE ABSTRACT. No free full text could be read. Do not claim knowledge of the method details, results or limitations beyond what the abstract states.\n\nAbstract:\n${a.abstract}`;
  }
  return `${head}\n\nYou have NO TEXT for this article, only the details above.`;
}
