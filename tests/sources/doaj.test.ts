import { describe, it, expect, vi, afterEach } from "vitest";
import { isJournalInDOAJ, normaliseTitle } from "@/lib/sources/doaj";

// Responses mirror real DOAJ API answers captured on 10 December 2026.
function mockDoaj(byQuery: Record<string, { total: number; results: unknown[] }>) {
  const calls: string[] = [];
  global.fetch = vi.fn(async (url: string) => {
    const query = decodeURIComponent(String(url).split("/journals/")[1].split("?")[0]);
    calls.push(query);
    const body = byQuery[query] ?? { total: 0, results: [] };
    return { ok: true, json: async () => body } as Response;
  }) as unknown as typeof fetch;
  return calls;
}

describe("isJournalInDOAJ", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("regression: a fuzzy name hit no longer counts (The Lancet vs The Lancet Regional Health)", async () => {
    mockDoaj({
      'bibjson.title.exact:"The Lancet"': {
        total: 1,
        results: [{ bibjson: { title: "The Lancet Regional Health. Western Pacific" } }],
      },
    });
    expect(await isJournalInDOAJ({ name: "The Lancet" })).toBe(false);
  });

  it("confirms by ISSN when OpenAlex supplies one", async () => {
    const calls = mockDoaj({ "issn:1441-2616": { total: 1, results: [{ bibjson: { title: "M/C Journal" } }] } });
    expect(await isJournalInDOAJ({ name: "M/C Journal", issns: ["1441-2616"] })).toBe(true);
    expect(calls).toEqual(["issn:1441-2616"]);
  });

  it("does not confirm a journal whose ISSNs are not listed", async () => {
    mockDoaj({});
    expect(
      await isJournalInDOAJ({ name: "European Journal of Business and Management", issns: ["2222-1905", "2222-2839"] })
    ).toBe(false);
  });

  it("falls back to an exact title match when there is no ISSN", async () => {
    mockDoaj({ 'bibjson.title.exact:"M/C Journal"': { total: 1, results: [{ bibjson: { title: "M/C Journal" } }] } });
    expect(await isJournalInDOAJ({ name: "M/C Journal" })).toBe(true);
  });
});

describe("normaliseTitle", () => {
  it("ignores case, a leading 'The', '&' and punctuation", () => {
    expect(normaliseTitle("The Journal of Work & Organisation")).toBe(normaliseTitle("journal of work and organisation"));
  });
});
