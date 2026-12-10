import { EvidenceCardData } from "@/lib/types";
import { searchOpenAlex } from "@/lib/sources/openalex";

// Important articles with no free copy (added 10 December 2026). Listed
// below the free results, clearly marked, so a student without library
// access still knows the article exists and can ask its author for a copy.
// A small, separate search: it must never slow down or crowd out the free
// results, so any failure here simply returns nothing.
export async function findPaywalled(
  query: string,
  options: { sinceYear?: number; contactEmail?: string; limit?: number }
): Promise<EvidenceCardData[]> {
  const results = await searchOpenAlex(query, {
    perPage: 8,
    sinceYear: options.sinceYear,
    contactEmail: options.contactEmail,
    openAccess: false,
  }).catch(() => [] as EvidenceCardData[]);
  return results
    .filter((r) => !r.isPreprint && r.doi && !r.fullTextUrl && r.sourceType === "journal")
    .slice(0, options.limit ?? 3);
}
