const DOAJ_JOURNAL_SEARCH = "https://doaj.org/api/search/journals";

// Journal-level open-access and peer-review confirmation, free, no key.
// This is the source that can upgrade an evidence card's peer-review label
// from "likely" to "verified", per blueprint section 6.
//
// Found in the 10 December 2026 site test: this used to search DOAJ by
// journal NAME and treat any result as confirmation. DOAJ's name search is
// fuzzy, so "The Lancet" matched "The Lancet Regional Health" and the
// IISTE "European Journal of Business and Management" matched "European
// Journal of Management Issues"; both were badged "Peer reviewed, verified"
// although neither is in DOAJ. A journal is now confirmed only by an exact
// ISSN match, or, when OpenAlex has no ISSN for it, by an exact title match.
export async function isJournalInDOAJ(journal: {
  name: string | null;
  issns?: string[] | null;
}): Promise<boolean> {
  const issns = (journal.issns ?? []).filter((i) => /^\d{4}-\d{3}[\dX]$/i.test(i)).slice(0, 3);
  if (issns.length > 0) {
    const query = issns.map((i) => `issn:${i.toUpperCase()}`).join(" OR ");
    const data = await searchDoaj(query);
    return Boolean(data && data.total > 0);
  }

  const name = journal.name?.trim();
  if (!name) return false;
  const data = await searchDoaj(`bibjson.title.exact:"${name.replace(/"/g, "")}"`);
  if (!data) return false;
  const target = normaliseTitle(name);
  return data.results.some(
    (r) =>
      normaliseTitle(r.bibjson?.title ?? "") === target ||
      normaliseTitle(r.bibjson?.alternative_title ?? "") === target
  );
}

interface DoajSearchResult {
  total: number;
  results: { bibjson?: { title?: string; alternative_title?: string } }[];
}

async function searchDoaj(query: string): Promise<DoajSearchResult | null> {
  const res = await fetch(`${DOAJ_JOURNAL_SEARCH}/${encodeURIComponent(query)}?pageSize=10`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  const data = await res.json().catch(() => null);
  if (!data || !Array.isArray(data.results)) return null;
  return { total: Number(data.total) || data.results.length, results: data.results };
}

export function normaliseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
