import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// End-to-end through the AI routes with OpenAlex, the PDF host and the
// Anthropic API replaced by recorded-style responses. Checks the wiring:
// the article is loaded on the server, the full text reaches the model with
// page markers, the teaching prompt is used, and the reply is shaped.

const WORK = {
  id: "https://openalex.org/W2117692326",
  doi: "https://doi.org/10.2307/2666999",
  title: "Psychological Safety and Learning Behavior in Work Teams",
  publication_year: 1999,
  type: "article",
  authorships: [{ author: { display_name: "Amy C. Edmondson" } }],
  primary_location: { source: { display_name: "Administrative Science Quarterly", type: "journal" } },
  open_access: { is_oa: true },
  best_oa_location: { pdf_url: "https://repository.example/edmondson.pdf", version: "publishedVersion" },
  abstract_inverted_index: { This: [0], paper: [1], presents: [2], a: [3], model: [4], of: [5], team: [6], learning: [7], and: [8], tests: [9], it: [10], in: [11], "teams.": [12] },
  related_works: ["https://openalex.org/W1"],
};

let anthropicBodies: any[] = [];

function mockUpstream(reply: string) {
  anthropicBodies = [];
  const pdf = readFileSync(join(__dirname, "../fixtures/two-pages.pdf"));
  global.fetch = vi.fn(async (input: any, init?: any) => {
    const url = String(input);
    if (url.startsWith("https://api.openalex.org/works/W2117692326")) {
      return new Response(JSON.stringify(WORK), { status: 200 });
    }
    if (url.startsWith("https://repository.example/")) {
      return new Response(pdf, { status: 200, headers: { "content-type": "application/pdf" } });
    }
    if (url === "https://api.anthropic.com/v1/messages") {
      anthropicBodies.push(JSON.parse(init.body));
      return new Response(
        JSON.stringify({ content: [{ type: "text", text: reply }], usage: { input_tokens: 900, output_tokens: 300 } }),
        { status: 200 }
      );
    }
    return new Response("not found", { status: 404 });
  }) as unknown as typeof fetch;
}

function post(path: string, body: unknown) {
  return new NextRequest(`http://localhost${path}`, { method: "POST", body: JSON.stringify(body) });
}

describe("AI routes", () => {
  const originalFetch = global.fetch;
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = "test-key";
  });
  afterEach(() => {
    global.fetch = originalFetch;
    delete process.env.ANTHROPIC_API_KEY;
  });

  it("insights: reads the free PDF and returns a parsed reading card", async () => {
    mockUpstream(
      JSON.stringify({
        researchQuestion: "Does psychological safety support team learning?",
        approach: "Survey.",
        context: { where: "US", who: "51 teams", sector: "Manufacturing", when: "Not stated" },
        findings: ["Safety linked to learning (PDF page 1)."],
        strength: "One company.",
        limitations: ["Single company (PDF page 2)."],
        currency: "Older; pair with recent research.",
        whereToRead: "Method and Discussion.",
        questionsForYou: ["a?", "b?", "c?"],
      })
    );
    const { POST } = await import("@/app/api/insights/route");
    const res = await POST(post("/api/insights", { id: "W2117692326" }));
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.basis).toBe("full-text");
    expect(data.card.limitations[0]).toMatch(/Single company/);

    const sent = anthropicBodies[0];
    expect(sent.model).toBe("claude-haiku-5-5");
    expect(sent.system[0].text).toMatch(/critical reading card/);
    expect(sent.system[1].text).toMatch(/\[PDF page 2\][\s\S]*single manufacturing company/);
    expect(sent.system[1].cache_control).toEqual({ type: "ephemeral" });
    // Regression, 11 December 2026: the 5.5 models reject temperature.
    expect(sent).not.toHaveProperty("temperature");
    // Thinking counts toward max_tokens on 5.5 models: leave room and keep it light.
    expect(sent.output_config).toEqual({ effort: "low" });
    expect(sent.max_tokens).toBeGreaterThanOrEqual(6000);
  });

  it("ask: sends the conversation to the tutor model with the tutor prompt", async () => {
    mockUpstream("They surveyed 51 teams (Method, PDF page 1). Does that sample match your case?");
    const { POST } = await import("@/app/api/ask/route");
    const res = await POST(
      post("/api/ask", { id: "W2117692326", mode: "ask", messages: [{ role: "user", content: "What method did they use?" }] })
    );
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.reply).toMatch(/Does that sample match your case\?/);
    expect(anthropicBodies[0].model).toBe("claude-sonnet-5-5");
    expect(anthropicBodies[0].system[0].text).toMatch(/reading tutor/);
  });

  it("check: uses the describe-or-argue prompt on the latest passage only", async () => {
    mockUpstream("Verdict: Describes the article.");
    const { POST } = await import("@/app/api/ask/route");
    await POST(
      post("/api/ask", {
        id: "W2117692326",
        mode: "check",
        messages: [
          { role: "user", content: "old" },
          { role: "assistant", content: "old reply" },
          { role: "user", content: "Edmondson (1999) says teams learn when safe." },
        ],
      })
    );
    expect(anthropicBodies[0].system[0].text).toMatch(/Diagnose it/);
    expect(anthropicBodies[0].messages).toHaveLength(1);
  });

  it("refuses to run without an API key, so the site never errors when AI is off", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    mockUpstream("unused");
    const { POST } = await import("@/app/api/insights/route");
    const res = await POST(post("/api/insights", { id: "W2117692326" }));
    expect(res.status).toBe(503);
    expect((await res.json()).paused).toBe(true);
    expect(anthropicBodies).toHaveLength(0);
  });

  it("rejects an ID that is not an OpenAlex work", async () => {
    mockUpstream("unused");
    const { POST } = await import("@/app/api/ask/route");
    const res = await POST(post("/api/ask", { id: "https://evil.example", messages: [{ role: "user", content: "hi" }] }));
    expect(res.status).toBe(400);
  });
});
