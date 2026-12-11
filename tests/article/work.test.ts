import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { articleForPrompt, ArticleContent, joinPages, MAX_ARTICLE_CHARS, normaliseWorkId, pdfMatchesTitle, rebuildAbstract } from "@/lib/article/work";
import { extractPdfPages } from "@/lib/article/pdf";
import { requestMessage } from "@/lib/article/request";
import { EvidenceCardData } from "@/lib/types";

const CARD: EvidenceCardData = {
  id: "https://openalex.org/W2117692326",
  title: "Psychological Safety and Learning Behavior in Work Teams",
  authors: ["Amy C. Edmondson"],
  year: 1999,
  journal: "Administrative Science Quarterly",
  doi: "10.2307/2666999",
  sourceType: "journal",
  peerReview: "likely",
  openAccess: "unknown",
  version: "unknown",
  fullTextUrl: null,
  linkCheckedAt: "2026-12-10T00:00:00Z",
  method: null,
  isPreprint: false,
};

describe("normaliseWorkId", () => {
  it("accepts a bare ID or an OpenAlex URL", () => {
    expect(normaliseWorkId("W2117692326")).toBe("W2117692326");
    expect(normaliseWorkId("https://openalex.org/W2117692326")).toBe("W2117692326");
  });
  it("rejects anything else, so only real indexed articles reach the AI", () => {
    expect(normaliseWorkId("https://evil.example/W1")).toBeNull();
    expect(normaliseWorkId("W2117692326; drop")).toBeNull();
    expect(normaliseWorkId(42)).toBeNull();
  });
});

describe("rebuildAbstract", () => {
  it("rebuilds OpenAlex's inverted index in word order", () => {
    const index = { Teams: [0], learn: [1], when: [2], they: [3], feel: [4], psychologically: [5], "safe,": [6], and: [7], this: [8], study: [9], shows: [10], why: [11] };
    expect(rebuildAbstract(index)).toBe("Teams learn when they feel psychologically safe, and this study shows why");
  });
  it("returns null when there is no usable abstract", () => {
    expect(rebuildAbstract(null)).toBeNull();
    expect(rebuildAbstract({ Short: [0] })).toBeNull();
  });
});

describe("PDF reading", () => {
  it("reads each page of a real PDF and labels it with its PDF page number", async () => {
    const data = new Uint8Array(readFileSync(join(__dirname, "../fixtures/two-pages.pdf")));
    const pages = await extractPdfPages(data);
    expect(pages).toHaveLength(2);
    const joined = joinPages(pages);
    expect(joined.text).toMatch(/\[PDF page 1\][\s\S]*survey of 51 teams[\s\S]*\[PDF page 2\][\s\S]*single manufacturing company/);
    expect(joined.truncated).toBe(false);
  });

  it("cuts a very long article at a page boundary and says so", () => {
    const pages = Array.from({ length: 100 }, (_, i) => `Page ${i + 1} `.repeat(400));
    const joined = joinPages(pages);
    expect(joined.truncated).toBe(true);
    expect(joined.text.length).toBeLessThanOrEqual(MAX_ARTICLE_CHARS);
    expect(joined.pages).toBe(100);
  });
});

describe("pdfMatchesTitle", () => {
  it("accepts a PDF whose opening pages carry the article's title", () => {
    expect(pdfMatchesTitle(["Journal of X\nPsychological Safety and Learning Behavior in Work Teams\nAmy Edmondson"], CARD.title)).toBe(true);
  });
  it("regression: rejects a PDF of a different paper (11 December 2026 live test)", () => {
    expect(
      pdfMatchesTitle(
        ["The Legal Philosophy of International Sanctions. Latreche, Othmane and Bellabaci. Abstract: sanctions regimes..."],
        "A Study on Psychological Safety, Team Learning Behavior, And Its Effect on Team Performance"
      )
    ).toBe(false);
  });
});

describe("articleForPrompt", () => {
  const base: ArticleContent = { card: CARD, abstract: "An abstract about teams.", fullText: null, basis: "abstract", fullTextSource: null, repositoryUrl: null, hasPageNumbers: false, pageCount: null, truncated: false, relatedIds: [] };
  it("tells the AI plainly when it only has the abstract", () => {
    expect(articleForPrompt(base)).toMatch(/ONLY THE ABSTRACT/);
  });
  it("tells the AI when it has the full text", () => {
    expect(articleForPrompt({ ...base, basis: "full-text", fullText: "[PDF page 1]\nText", fullTextSource: "openalex", hasPageNumbers: true })).toMatch(/FULL TEXT, read from the free PDF/);
  });
  it("tells the AI a CORE copy may be a manuscript, and to cite sections when there are no page markers", () => {
    const prompt = articleForPrompt({ ...base, basis: "full-text", fullText: "Text", fullTextSource: "core", hasPageNumbers: false });
    expect(prompt).toMatch(/repository copy found through CORE/);
    expect(prompt).toMatch(/never to page numbers/);
  });
});

describe("requestMessage", () => {
  it("writes a polite request naming the article, for the student to complete and send", () => {
    const m = requestMessage(CARD);
    expect(m).toMatch(/^Dear Amy C\. Edmondson,/);
    expect(m).toContain('"Psychological Safety and Learning Behavior in Work Teams" (Administrative Science Quarterly, 1999)');
    expect(m).toContain("[Your name]");
  });
});
