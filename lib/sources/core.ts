import { getCached, setCached } from "@/lib/upstash";
import { extractPdfPages } from "@/lib/article/pdf";

// CORE (core.ac.uk) as a second route to full text (added 11 December 2026).
// CORE gathers open-access copies from thousands of university and subject
// repositories, including accepted manuscripts of articles whose publisher
// version is paywalled or blocks automated reading.
//
// Tested live on 11 December 2026 before building:
//   - Without a key, CORE allows 10 requests a minute (x-ratelimit-limit).
//   - Of 9 articles from large publishers that ReferenceLib could not read,
//     CORE held a record with a download link for 1.
//   - That download link returned an HTML block page to an automated
//     request, and search results carried only a 35-character placeholder
//     in fullText, which suggests the text itself is released with a key.
// So this code works without a key at low volume, uses CORE_API_KEY when it
// is set, and is cheap when it finds nothing. Every lookup, hit or miss, is
// cached for 30 days to stay inside CORE's limits.

const CORE_SEARCH = "https://api.core.ac.uk/v3/search/works";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export interface CoreCopy {
  // Text with [PDF page N] markers when read from a PDF; plain text when CORE
  // supplied its own extracted text (no page numbers).
  pages: string[] | null;
  plainText: string | null;
  // CORE's page for the repository copy, safe to show students.
  url: string;
}

interface CoreWork {
  title?: string;
  doi?: string;
  downloadUrl?: string;
  fullText?: string;
  links?: { type?: string; url?: string }[];
  id?: number;
}

function headers(): HeadersInit {
  const h: Record<string, string> = { Accept: "application/json" };
  if (process.env.CORE_API_KEY) h.Authorization = `Bearer ${process.env.CORE_API_KEY}`;
  return h;
}

export async function findCoreCopy(
  doi: string,
  matchesTitle: (pages: string[]) => boolean
): Promise<CoreCopy | null> {
  const key = `referencelib:core:v1:${doi.toLowerCase()}`;
  const cached = await getCached<CoreCopy | { miss: true }>(key);
  if (cached) return "miss" in cached ? null : cached;

  const copy = await lookup(doi, matchesTitle).catch(() => null);
  await setCached(key, copy ?? { miss: true }, THIRTY_DAYS);
  return copy;
}

async function lookup(doi: string, matchesTitle: (pages: string[]) => boolean): Promise<CoreCopy | null> {
  const params = new URLSearchParams({ q: `doi:"${doi}"`, limit: "3" });
  const res = await fetch(`${CORE_SEARCH}?${params.toString()}`, {
    headers: headers(),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { results?: CoreWork[] };

  for (const work of data.results ?? []) {
    const display = work.links?.find((l) => l.type === "display")?.url ?? (work.id ? `https://core.ac.uk/works/${work.id}` : null);

    // 1. CORE's own extracted text, when it supplies it (with a key).
    const text = (work.fullText ?? "").trim();
    if (text.length > 3000 && matchesTitle([text.slice(0, 6000)])) {
      return { pages: null, plainText: text, url: display ?? work.downloadUrl ?? "" };
    }

    // 2. The repository PDF.
    if (work.downloadUrl) {
      const pdf = await fetch(work.downloadUrl, {
        headers: { Accept: "application/pdf", "User-Agent": "ReferenceLib/1.0 (+https://www.referencelib.com)" },
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
      }).catch(() => null);
      if (!pdf || !pdf.ok) continue;
      const buffer = new Uint8Array(await pdf.arrayBuffer().catch(() => new ArrayBuffer(0)));
      if (buffer.length < 1000 || String.fromCharCode(...buffer.slice(0, 4)) !== "%PDF") continue;
      const pages = await extractPdfPages(buffer).catch(() => null);
      if (!pages || pages.join("").trim().length < 2000 || !matchesTitle(pages)) continue;
      return { pages, plainText: null, url: display ?? work.downloadUrl };
    }
  }
  return null;
}
