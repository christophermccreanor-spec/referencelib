import { CrossrefVerification, VerifyAssessment, VerifyDifference } from "@/lib/types";

// Rule-based comparison between a pasted reference and a Crossref record.
//
// Found in the 10 December 2026 site test:
//   - A fabricated reference ("Hybrid working and quantum leadership
//     resilience in Gulf SMEs", Journal of Imaginary HR Studies) returned
//     three unrelated real articles as "closest title matches", with no
//     warning that the reference was probably not real.
//   - Edmondson's 1999 paper pasted with the year 2001 returned the right
//     paper but did not say the year was wrong.
// Students paste references here precisely to catch both of those, so the
// tool now gives a verdict instead of a bare list.

const STOP = new Set([
  "the", "and", "for", "with", "from", "into", "this", "that", "their", "its", "of", "in", "on",
  "a", "an", "to", "at", "by", "or", "as", "is", "are", "what", "how", "why", "does", "do",
  "available", "accessed", "doi", "org", "https", "http", "www", "pp", "vol", "edn", "journal",
]);

function words(text: string): string[] {
  return (text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]+/g) ?? []).filter(
    (w) => w.length >= 3 && !STOP.has(w)
  );
}

// Best guess at the title inside a pasted reference. Harvard (Cite Them
// Right) quotes article titles; APA puts the title after "(Year). ". Falls
// back to the whole text, which still works for a bare pasted title.
export function guessTitle(input: string): string {
  const quoted = input.match(/[\u2018'"\u201c]([^\u2018\u2019'"\u201c\u201d]{8,})[\u2019'"\u201d]/);
  if (quoted) return quoted[1].trim();
  const apa = input.match(/\(\d{4}[a-z]?\)\.\s*([^.?!]{8,}[.?!])/);
  if (apa) return apa[1].replace(/[.]$/, "").trim();
  return input.trim();
}

export function guessYear(input: string): number | null {
  const bracketed = input.match(/\((\d{4})[a-z]?\)/);
  if (bracketed) return Number(bracketed[1]);
  const any = input.match(/\b(19\d{2}|20\d{2})\b/);
  return any ? Number(any[1]) : null;
}

// Surnames written before the year: "Edmondson, A." / "Smith, J. and Jones, K."
export function guessSurnames(input: string): string[] {
  const head = input.split(/\(?\b(?:19|20)\d{2}\b/)[0] ?? "";
  return head.match(/\b([A-Z][A-Za-z'\u2019-]{1,})(?=,\s*[A-Z]\.|\s+[A-Z]\.)/g) ?? [];
}

// Share of `of` words that also appear in `within`, 0-1.
function coverage(of: string[], within: Set<string>): number {
  if (of.length === 0) return 0;
  return of.filter((w) => within.has(w)).length / of.length;
}

export function titleSimilarity(input: string, candidateTitle: string | undefined): number {
  if (!candidateTitle) return 0;
  const cand = Array.from(new Set(words(candidateTitle)));
  const guess = Array.from(new Set(words(guessTitle(input))));
  const inputWords = new Set(words(input));
  // Both directions must agree: the candidate's title is mostly present in
  // what was pasted, and the pasted title is mostly present in the
  // candidate's. Either alone lets a short or a long title match too easily.
  return Math.min(coverage(cand, inputWords), coverage(guess, new Set(cand)));
}

const MATCH = 0.75;
const NO_MATCH = 0.45;

export function assessCandidate(input: string, candidate: CrossrefVerification): VerifyAssessment {
  const similarity = titleSimilarity(input, candidate.title);
  const differences: VerifyDifference[] = [];

  const year = guessYear(input);
  if (year && candidate.year && year !== candidate.year) {
    differences.push({ field: "year", pasted: String(year), record: String(candidate.year) });
  }

  const surnames = guessSurnames(input);
  const recordFirst = candidate.authors?.[0]?.toLowerCase();
  if (surnames.length > 0 && recordFirst && !surnames.some((n) => n.toLowerCase() === recordFirst)) {
    differences.push({ field: "first author", pasted: surnames[0], record: candidate.authors![0] });
  }

  if (similarity >= MATCH) {
    return { verdict: differences.length ? "match-with-differences" : "match", similarity, differences };
  }
  if (similarity < NO_MATCH) return { verdict: "no-match", similarity, differences: [] };
  return { verdict: "possible-match", similarity, differences };
}

// The single verdict shown at the top of a title search: the best-scoring
// candidate decides it.
export function assessTitleSearch(
  input: string,
  candidates: CrossrefVerification[]
): { best: number | null; assessment: VerifyAssessment } {
  let best: number | null = null;
  let bestAssessment: VerifyAssessment = { verdict: "no-match", similarity: 0, differences: [] };
  candidates.forEach((c, i) => {
    const a = assessCandidate(input, c);
    if (best === null || a.similarity > bestAssessment.similarity) {
      best = i;
      bestAssessment = a;
    }
  });
  if (bestAssessment.verdict === "no-match") best = null;
  return { best, assessment: bestAssessment };
}

// A DOI lookup confirms the DOI exists. If the student pasted a full
// reference around it, the other details are checked against the record.
export function assessDoiResult(input: string, record: CrossrefVerification): VerifyAssessment {
  const rest = input.replace(/(?:https?:\/\/(?:dx\.)?doi\.org\/)?10\.\d{4,9}\/[^\s"'<>]+/i, "").trim();
  if (words(rest).length < 3) return { verdict: "match", similarity: 1, differences: [] };
  const a = assessCandidate(rest, record);
  if (a.verdict === "no-match" || a.verdict === "possible-match") {
    // The DOI is real but belongs to a different work than the one described.
    return { verdict: "doi-mismatch", similarity: a.similarity, differences: a.differences };
  }
  return a;
}
