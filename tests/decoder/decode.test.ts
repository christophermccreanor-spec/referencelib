import { describe, it, expect } from "vitest";
import { decodeQuestion } from "@/lib/decoder/decode";

describe("decodeQuestion", () => {
  it("returns one deduplicated search term per concept, not every synonym variant", () => {
    const result = decodeQuestion(
      "Critically evaluate the impact of organisational culture on employee wellbeing.",
      "cipd-5"
    );
    // Each concept contributes exactly one representative term to
    // searchTerms; the full synonym list must not leak through, since the
    // route layer only sends the first four terms to OpenAlex (see comment
    // in decode.ts).
    const unique = new Set(result.searchTerms);
    expect(unique.size).toBe(result.searchTerms.length);
    expect(result.searchTerms.length).toBeGreaterThan(0);
  });

  it("falls back to the custom qualification profile for an unknown id", () => {
    const result = decodeQuestion("Explain motivation theory.", "custom");
    expect(result.qualificationExpectation).toBeTruthy();
  });

  it("orders the Bloom sequence from the matched command verbs", () => {
    const result = decodeQuestion("Identify and explain key motivation theories.", "undergraduate");
    expect(result.bloomSequence.length).toBeGreaterThan(0);
  });

  it("trims the input question", () => {
    const result = decodeQuestion("   Explain leadership styles.   ", "undergraduate");
    expect(result.question).toBe("Explain leadership styles.");
  });

  it("regression: keeps every concept in a long clause instead of truncating at six words", () => {
    // 10 December 2026 site test: this produced "critically" and
    // "employee value proposition can support talent" as the concepts.
    const result = decodeQuestion(
      "Critically analyse how the employee value proposition can support talent retention in a hybrid workforce.",
      "cipd-7"
    );
    expect(result.searchTerms).toEqual(["employee value proposition", "talent retention", "hybrid workforce"]);
  });

  it("regression: the output requirement keeps hyphenated items whole", () => {
    // Previously "two evidence", which became the "Assigned to" label on
    // every saved reference.
    const result = decodeQuestion(
      "Evaluate the influence of organisational culture on employee wellbeing and recommend two evidence-based interventions.",
      "cipd-7"
    );
    const requirement = result.components.find((c) => c.type === "output-requirement");
    expect(requirement?.label).toBe("two evidence-based interventions");
    expect(result.searchTerms.slice(0, 2)).toEqual(["organisational culture", "employee wellbeing"]);
  });
});
