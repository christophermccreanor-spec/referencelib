"use client";

import { useState } from "react";
import { EvidenceCardData } from "@/lib/types";
import type { InsightsCard } from "@/lib/ai/prompts";

// The AI reading tools under each evidence card (added 10 December 2026):
// a critical reading card, an "Ask this article" tutor with a
// "Describe or argue?" check, and "More like this". The design brief is
// Christopher's: students must think and engage with the article, not be
// handed answers, so every tool points back into the article and ends with
// a question for the student. See lib/ai/prompts.ts.

type Panel = "insights" | "ask" | "related" | null;
type Basis = "full-text" | "abstract";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const STARTERS = [
  "Summarise this article",
  "What method did the authors use, and on whom?",
  "What are the main findings?",
  "What limitations do the authors admit?",
  "Does this study's context fit my case?",
  "What in this article could challenge my argument?",
];

const BASIS_NOTE: Record<Basis, string> = {
  "full-text": "Based on the full text of the free PDF. Page numbers are PDF pages: check the printed page number before you cite.",
  abstract: "Based on the abstract only. No free full text could be read, so this cannot speak to the method, results or limitations in detail.",
};

const CHECK_TAIL =
  "AI can be wrong. Check everything against the article itself: the article is your source, not this tool.";

export function ArticleTools({ card }: { card: EvidenceCardData }) {
  const [panel, setPanel] = useState<Panel>(null);

  const [insights, setInsights] = useState<{ card: InsightsCard; basis: Basis } | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  const [mode, setMode] = useState<"ask" | "check">("ask");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askBasis, setAskBasis] = useState<Basis | null>(null);

  const [related, setRelated] = useState<EvidenceCardData[] | null>(null);
  const [relatedLoading, setRelatedLoading] = useState(false);

  function toggle(next: Exclude<Panel, null>) {
    const opening = panel !== next;
    setPanel(opening ? next : null);
    if (!opening) return;
    if (next === "insights" && !insights && !insightsLoading) loadInsights();
    if (next === "related" && !related && !relatedLoading) loadRelated();
  }

  async function loadInsights() {
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: card.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The reading card could not be produced.");
      setInsights({ card: data.card, basis: data.basis });
    } catch (e) {
      setInsightsError(e instanceof Error ? e.message : "The reading card could not be produced.");
    } finally {
      setInsightsLoading(false);
    }
  }

  async function loadRelated() {
    setRelatedLoading(true);
    try {
      const res = await fetch("/api/article", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: card.id, related: true }),
      });
      const data = await res.json();
      setRelated(res.ok ? data.related ?? [] : []);
    } catch {
      setRelated([]);
    } finally {
      setRelatedLoading(false);
    }
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || asking) return;
    const next: Message[] = mode === "check" ? [{ role: "user", content }] : [...messages, { role: "user", content }];
    setMessages(mode === "check" ? [...messages, { role: "user", content }] : next);
    setDraft("");
    setAsking(true);
    setAskError(null);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: card.id, mode, messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No answer came back.");
      setAskBasis(data.basis === "full-text" ? "full-text" : "abstract");
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setAskError(e instanceof Error ? e.message : "No answer came back.");
      setMessages((m) => m.slice(0, -1));
      setDraft(content);
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label={`Reading tools for ${card.title}`}>
        <button className={`btn ${panel === "insights" ? "btn-active" : ""}`} aria-expanded={panel === "insights"} onClick={() => toggle("insights")}>
          AI reading card
        </button>
        <button className={`btn ${panel === "ask" ? "btn-active" : ""}`} aria-expanded={panel === "ask"} onClick={() => toggle("ask")}>
          Ask this article
        </button>
        <button className={`btn ${panel === "related" ? "btn-active" : ""}`} aria-expanded={panel === "related"} onClick={() => toggle("related")}>
          More like this
        </button>
      </div>

      {panel === "insights" && (
        <div className="grid gap-2 rounded-md bg-sky-50 p-3 text-sm text-neutral-800" aria-live="polite">
          {insightsLoading && <div>Reading the article and preparing your reading card. This can take up to 30 seconds...</div>}
          {insightsError && <div className="text-red-700">{insightsError}</div>}
          {insights && <InsightsView insights={insights.card} basis={insights.basis} />}
        </div>
      )}

      {panel === "ask" && (
        <div className="grid gap-2 rounded-md bg-sky-50 p-3 text-sm text-neutral-800">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Ask mode">
            <button role="tab" aria-selected={mode === "ask"} className={`btn ${mode === "ask" ? "btn-primary" : ""}`} onClick={() => setMode("ask")}>
              Ask a question
            </button>
            <button role="tab" aria-selected={mode === "check"} className={`btn ${mode === "check" ? "btn-primary" : ""}`} onClick={() => setMode("check")}>
              Describe or argue?
            </button>
          </div>
          <div className="text-xs text-neutral-600">
            {mode === "ask"
              ? "This tutor helps you think with the article. It answers from the article, shows you where to look, and asks you questions back. It will not write any part of your assignment."
              : "Paste a sentence or short passage you have written that uses this article. The tutor tells you whether it describes the article or uses it to argue, and asks one question to take it further. It will not rewrite it for you."}
          </div>

          {mode === "ask" && messages.length === 0 && (
            <div className="flex flex-wrap gap-1.5">
              {STARTERS.map((s) => (
                <button key={s} className="btn text-xs" onClick={() => send(s)} disabled={asking}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {messages.length > 0 && (
            <div className="grid gap-2" aria-live="polite">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`whitespace-pre-wrap rounded-md p-2 ${m.role === "user" ? "bg-white text-neutral-700" : "bg-white/60 text-neutral-900"}`}
                >
                  <span className="sr-only">{m.role === "user" ? "You: " : "Tutor: "}</span>
                  {m.role === "user" && <strong className="text-xs text-neutral-500">You </strong>}
                  {m.content}
                </div>
              ))}
            </div>
          )}
          {asking && <div className="text-neutral-600">Thinking about the article...</div>}
          {askError && <div className="text-red-700">{askError}</div>}

          <label className="form-label">
            {mode === "ask" ? "Your question or the point you are making" : "Your sentence or passage"}
            <textarea
              className="form-control min-h-[70px]"
              value={draft}
              maxLength={2000}
              placeholder={
                mode === "ask"
                  ? "For example: I want to argue that hybrid work reduces turnover. Does this study support that?"
                  : "Paste what you wrote about this article."
              }
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-primary" onClick={() => send(draft)} disabled={asking || !draft.trim()}>
              {mode === "ask" ? "Ask" : "Check my writing"}
            </button>
            {messages.length > 0 && (
              <button className="btn btn-ghost" onClick={() => setMessages([])} disabled={asking}>
                Start again
              </button>
            )}
          </div>
          <div className="text-xs text-neutral-500">
            {askBasis ? `${BASIS_NOTE[askBasis]} ` : ""}
            {CHECK_TAIL}
          </div>
        </div>
      )}

      {panel === "related" && (
        <div className="grid gap-2 rounded-md bg-neutral-50 p-3 text-sm" aria-live="polite">
          {relatedLoading && <div>Finding related research...</div>}
          {related && related.length === 0 && <div className="text-neutral-500">No related articles listed for this one.</div>}
          {related?.map((r) => (
            <div key={r.id} className="grid gap-0.5 border-t border-neutral-200 pt-2 first:border-t-0 first:pt-0">
              <div className="font-medium">{r.title}</div>
              <div className="text-xs text-neutral-500">
                {r.authors.slice(0, 2).join(", ") || "Author unknown"}
                {r.authors.length > 2 ? " et al." : ""} · {r.journal ?? "Source unknown"} · {r.year ?? "n.d."}
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {r.fullTextUrl ? (
                  <a className="text-sky-700 hover:underline" href={r.fullTextUrl} target="_blank" rel="noreferrer">
                    Read free<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <>
                    <span className="text-neutral-500">No free copy found</span>
                    <a className="text-sky-700 hover:underline" href={scholarUrl(r.title)} target="_blank" rel="noreferrer">
                      Find on Google Scholar<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          ))}
          {related && related.length > 0 && (
            <div className="text-xs text-neutral-500">Related articles listed by OpenAlex. Check each one is peer reviewed and recent enough for your work.</div>
          )}
        </div>
      )}
    </div>
  );
}

function InsightsView({ insights, basis }: { insights: InsightsCard; basis: Basis }) {
  const ctx = insights.context;
  return (
    <div className="grid gap-2">
      <div className="text-xs text-neutral-600">{BASIS_NOTE[basis]}</div>
      <Section title="What the study asked">{insights.researchQuestion}</Section>
      <Section title="How it was done">{insights.approach}</Section>
      <Section title="Context: check it against your case">
        Where: {ctx.where}. Who: {ctx.who}. Sector: {ctx.sector}. When: {ctx.when}.
      </Section>
      {insights.findings.length > 0 && (
        <Section title="What the authors report">
          <ul className="ml-4 list-disc">
            {insights.findings.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </Section>
      )}
      {insights.strength && <Section title="How strong is this evidence?">{insights.strength}</Section>}
      {insights.limitations.length > 0 && (
        <Section title="Limitations the authors admit">
          <ul className="ml-4 list-disc">
            {insights.limitations.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </Section>
      )}
      {insights.currency && <Section title="Is it recent enough?">{insights.currency}</Section>}
      {insights.whereToRead && <Section title="Where to read closely">{insights.whereToRead}</Section>}
      {insights.questionsForYou.length > 0 && (
        <div className="grid gap-1 rounded-md border border-sky-200 bg-white p-2">
          <strong>Questions for you to answer</strong>
          <ol className="ml-4 list-decimal">
            {insights.questionsForYou.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
          <span className="text-xs text-neutral-500">
            Your answers to these are what turn a description of this article into an argument. Use &ldquo;Ask this article&rdquo; to test them.
          </span>
        </div>
      )}
      <div className="text-xs italic text-neutral-500">
        Written by AI as a guide to reading the article, not a substitute for it. Do not copy it into your work. {CHECK_TAIL}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <strong className="text-xs uppercase tracking-wide text-neutral-600">{title}</strong>
      <div>{children}</div>
    </div>
  );
}

export function scholarUrl(title: string): string {
  return `https://scholar.google.com/scholar?q=${encodeURIComponent(`"${title}"`)}`;
}
