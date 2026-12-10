import { describe, it, expect } from "vitest";
import { extractParagraphSearchTerms } from "@/lib/decoder/paragraph-extraction";

describe("extractParagraphSearchTerms", () => {
  it("regression: keeps the paragraph's actual topic words instead of auxiliary verbs and prepositions", () => {
    // Live pilot paragraph that previously returned four completely
    // unrelated results (AI ethics in higher education, an unrelated
    // theology journal, a book on legal history, a 1920s employment
    // thesis) because "has" was not filtered as a stopword, silently
    // pushing "wellbeing" out past the six-word cap in the first concept,
    // and "through"/"within" polluted the second concept's search term.
    const terms = extractParagraphSearchTerms(
      "Organisational culture has a significant influence on employee wellbeing, " +
        "particularly through the psychological safety it creates within teams."
    );
    const joined = terms.join(" ").toLowerCase();
    expect(joined).toContain("wellbeing");
    expect(joined).not.toContain("has ");
    expect(joined).not.toMatch(/\bthrough\b/);
    expect(joined).not.toMatch(/\bwithin\b/);
  });

  it("returns no terms for a paragraph with no identifiable concept", () => {
    expect(extractParagraphSearchTerms("It was that.")).toEqual([]);
  });

  it("regression: splits a paragraph into short noun phrases, not clause-length strings", () => {
    // 10 December 2026 site test. The old extractor produced terms such as
    // "line managers play key role creating" and sent about 20 words to
    // OpenAlex as one query.
    const terms = extractParagraphSearchTerms(
      "Psychological safety allows employees to raise concerns without fear of blame, which supports " +
        "learning in teams. Line managers play a key role in creating this climate, and organisations " +
        "with supportive leadership report lower absence and higher engagement."
    );
    expect(terms.slice(0, 3)).toEqual(["psychological safety", "line managers", "supportive leadership"]);
    for (const t of terms) expect(t.split(" ").length).toBeLessThanOrEqual(3);
    expect(terms.join(" ")).not.toMatch(/\b(allows|play|creating|report)\b/);
  });

  it("does not join words across a sentence boundary", () => {
    const terms = extractParagraphSearchTerms("Engagement matters in teams. Line managers shape it.");
    expect(terms).not.toContain("teams line managers");
    expect(terms).toContain("line managers");
  });

  it("ignores in-text citations", () => {
    const terms = extractParagraphSearchTerms("Flexible working improves retention (CIPD, 2023).");
    expect(terms.join(" ")).not.toMatch(/cipd|2023/);
  });
});
