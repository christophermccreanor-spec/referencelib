import { describe, it, expect } from "vitest";
import { costUsd } from "@/lib/ai/budget";

// Prices from platform.claude.com/docs/en/about-claude/pricing, 10 December 2026.
describe("costUsd", () => {
  it("costs a Haiku reading card at the standard rate", () => {
    // 35,000 tokens in, 800 out: 35,000 x $0.10/M + 800 x $0.50/M
    expect(costUsd("claude-haiku-5-5", { input_tokens: 35_000, output_tokens: 800 })).toBeCloseTo(0.0039, 6);
  });

  it("switches Haiku to the long-prompt rate above 100K input tokens, counting cache tokens", () => {
    const cost = costUsd("claude-haiku-5-5", {
      input_tokens: 10_000,
      cache_read_input_tokens: 95_000,
      output_tokens: 1_000,
    });
    // 10,000 x 0.50 + 95,000 x 0.05 + 1,000 x 2.50, per million
    expect(cost).toBeCloseTo(0.01225, 6);
  });

  it("costs a Sonnet tutor question with a cache write, then a cheap cache read", () => {
    const first = costUsd("claude-sonnet-5-5", { input_tokens: 200, cache_creation_input_tokens: 35_000, output_tokens: 300 });
    const second = costUsd("claude-sonnet-5-5", { input_tokens: 300, cache_read_input_tokens: 35_000, output_tokens: 300 });
    expect(first).toBeCloseTo(0.0909, 4);
    expect(second).toBeCloseTo(0.0071, 4);
    expect(second).toBeLessThan(first / 10);
  });

  it("costs an unknown model at the highest listed rate, so a model change never loosens the cap", () => {
    expect(costUsd("some-future-model", { input_tokens: 1_000_000 })).toBe(2);
  });
});
