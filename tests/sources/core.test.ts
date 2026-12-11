import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { findCoreCopy } from "@/lib/sources/core";
import { pdfMatchesTitle } from "@/lib/article/work";

const TITLE = "Psychological safety and learning in teams";
const matches = (pages: string[]) => pdfMatchesTitle(pages, TITLE);
const PDF = readFileSync(join(__dirname, "../fixtures/two-pages.pdf"));

function mock(core: unknown, pdf?: Response) {
  const calls: string[] = [];
  global.fetch = vi.fn(async (input: any, init?: any) => {
    const url = String(input);
    calls.push(url);
    if (url.startsWith("https://api.core.ac.uk/v3/search/works")) {
      (calls as any).auth = init?.headers?.Authorization;
      return new Response(JSON.stringify(core), { status: 200 });
    }
    return pdf ?? new Response("blocked", { status: 403, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  return calls;
}

describe("findCoreCopy", () => {
  const original = global.fetch;
  afterEach(() => {
    global.fetch = original;
    delete process.env.CORE_API_KEY;
  });

  it("reads a repository PDF when the publisher's copy could not be read", async () => {
    mock(
      { results: [{ id: 1, title: TITLE, downloadUrl: "https://core.ac.uk/download/1.pdf", links: [{ type: "display", url: "https://core.ac.uk/works/1" }] }] },
      new Response(PDF, { status: 200 })
    );
    const copy = await findCoreCopy("10.1/abc", matches);
    expect(copy?.pages?.length).toBe(2);
    expect(copy?.url).toBe("https://core.ac.uk/works/1");
  });

  it("uses CORE's own text when it supplies it, and sends the API key when set", async () => {
    process.env.CORE_API_KEY = "core-test";
    const calls = mock({ results: [{ id: 2, title: TITLE, fullText: `${TITLE}. ` + "Teams were studied. ".repeat(300) }] });
    const copy = await findCoreCopy("10.1/def", matches);
    expect(copy?.plainText).toMatch(/^Psychological safety/);
    expect(copy?.pages).toBeNull();
    expect((calls as any).auth).toBe("Bearer core-test");
  });

  it("returns nothing when the download is blocked (as in the live test)", async () => {
    mock({ results: [{ id: 3, title: TITLE, downloadUrl: "https://core.ac.uk/download/3.pdf", fullText: "placeholder of 35 characters......" }] });
    expect(await findCoreCopy("10.1/ghi", matches)).toBeNull();
  });

  it("rejects a repository copy of a different paper", async () => {
    mock({ results: [{ id: 4, title: "Something else", downloadUrl: "https://core.ac.uk/download/4.pdf" }] }, new Response(PDF, { status: 200 }));
    expect(await findCoreCopy("10.1/jkl", (pages) => pdfMatchesTitle(pages, "International sanctions and legal philosophy"))).toBeNull();
  });
});
