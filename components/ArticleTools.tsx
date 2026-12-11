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

const CORE_NOTE =
  "Read from a free repository copy found through CORE. It may be the authors' accepted manuscript rather than the published version: check page numbers and wording against the published article before you cite.";

const CHECK_TAIL =
  "AI can be wrong. Check everything against the article itself: the article is your source, not this tool.";

export function ArticleTools({ card }: { card: EvidenceCardData }) {
  const [panel, setPanel] = useState<Panel>(null);

  const [insights, setInsights] = useState<{ card: InsightsCard; basis: Basis; source?: string | null; repositoryUrl?: string | null } | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  const [mode, setMode] = useState<"ask" | "check">("ask");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askBasis, setAskBasis] = useState<Basis | null>(null);
  const [askCore, setAskCore] = useState(false);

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
      setInsights({ card: data.card, basis: data.basis, source: data.source, repositoryUrl: data.repositoryUrl });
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
      setAskCore(data.source === "core");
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
        <ToolButton tone="indigo" active={panel === "insights"} onClick={() => toggle("insights")} label="AI reading card" icon={<IconCard />} />
        <ToolButton tone="teal" active={panel === "ask"} onClick={() => toggle("ask")} label="Ask this article" icon={<IconChat />} />
        <ToolButton tone="slate" active={panel === "related"} onClick={() => toggle("related")} label="More like this" icon={<IconLink />} />
      </div>

      {panel === "insights" && (
        <div className="grid gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-sm text-neutral-800" aria-live="polite">
          <PanelTitle tone="indigo" title="AI reading card" subtitle="A guide to reading this article closely. Not a summary to copy." />
          {insightsLoading && <Loading text="Reading the article and preparing your reading card. This can take up to 30 seconds." />}
          {insightsError && <ErrorNote text={insightsError} />}
          {insights && (
            <InsightsView insights={insights.card} basis={insights.basis} source={insights.source} repositoryUrl={insights.repositoryUrl} />
          )}
        </div>
      )}

      {panel === "ask" && (
        <div className="grid gap-3 rounded-xl border border-teal-200 bg-teal-50/50 p-3 text-sm text-neutral-800">
          <PanelTitle
            tone="teal"
            title={mode === "ask" ? "Ask this article" : "Describe or argue?"}
            subtitle={
              mode === "ask"
                ? "Your tutor answers from the article, shows you where to look, and asks you questions back. It will not write any part of your assignment."
                : "Paste a sentence you wrote that uses this article. You get a verdict and one question to take it further. It will not rewrite it for you."
            }
          />
          <div className="inline-flex w-fit rounded-lg border border-teal-200 bg-white p-0.5" role="tablist" aria-label="Ask mode">
            {(["ask", "check"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  mode === m ? (m === "ask" ? "bg-teal-700 text-white" : "bg-violet-700 text-white") : "text-neutral-600 hover:bg-neutral-100"
                }`}
                onClick={() => setMode(m)}
              >
                {m === "ask" ? "Ask a question" : "Describe or argue?"}
              </button>
            ))}
          </div>

          {mode === "ask" && messages.length === 0 && (
            <div className="grid gap-1.5">
              <div className="text-xs font-medium text-teal-900">Start with one of these, or type your own below:</div>
              <div className="flex flex-wrap gap-1.5">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    className="rounded-full border border-teal-300 bg-white px-3 py-1 text-xs text-teal-900 hover:bg-teal-100 disabled:opacity-50"
                    onClick={() => send(s)}
                    disabled={asking}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.length > 0 && (
            <div className="grid gap-2.5" aria-live="polite">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="ml-8 justify-self-end rounded-2xl rounded-br-sm bg-teal-700 px-3 py-2 text-white">
                    <span className="sr-only">You: </span>
                    <span className="whitespace-pre-wrap">{m.content}</span>
                  </div>
                ) : (
                  <div key={i} className="mr-6 grid gap-1 rounded-2xl rounded-bl-sm border border-neutral-200 bg-white px-3 py-2.5 shadow-sm">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">Tutor</span>
                    <span className="sr-only">Tutor: </span>
                    {isVerdict(m.content) ? <VerdictView text={m.content} /> : <RichText text={m.content} />}
                  </div>
                )
              )}
            </div>
          )}
          {asking && <Loading text="Your tutor is reading the article..." />}
          {askError && <ErrorNote text={askError} />}

          <label className="form-label">
            {mode === "ask" ? "Your question, or the point you are making" : "Your sentence or passage"}
            <textarea
              className="form-control min-h-[70px] bg-white"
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
            <button
              className={`inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40 ${
                mode === "ask" ? "bg-teal-700 hover:bg-teal-800" : "bg-violet-700 hover:bg-violet-800"
              }`}
              onClick={() => send(draft)}
              disabled={asking || !draft.trim()}
            >
              {mode === "ask" ? "Ask" : "Check my writing"}
            </button>
            {messages.length > 0 && (
              <button className="btn btn-ghost" onClick={() => setMessages([])} disabled={asking}>
                Start again
              </button>
            )}
          </div>
          <div className="text-xs text-neutral-500">
            {askBasis ? `${askCore ? CORE_NOTE : BASIS_NOTE[askBasis]} ` : ""}
            {CHECK_TAIL}
          </div>
        </div>
      )}

      {panel === "related" && (
        <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm" aria-live="polite">
          <PanelTitle tone="slate" title="More like this" subtitle="Related research listed by OpenAlex. No AI involved." />
          {relatedLoading && <Loading text="Finding related research..." />}
          {related && related.length === 0 && <div className="text-neutral-500">No related articles are listed for this one.</div>}
          {related?.map((r) => (
            <div key={r.id} className="grid gap-0.5 rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="font-medium">{r.title}</div>
              <div className="text-xs text-neutral-500">
                {r.authors.slice(0, 2).join(", ") || "Author unknown"}
                {r.authors.length > 2 ? " et al." : ""} · {r.journal ?? "Source unknown"} · {r.year ?? "n.d."}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {r.fullTextUrl ? (
                  <a className="font-medium text-teal-800 hover:underline" href={r.fullTextUrl} target="_blank" rel="noreferrer">
                    Read free<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">No free copy found</span>
                    <a className="font-medium text-teal-800 hover:underline" href={scholarUrl(r.title)} target="_blank" rel="noreferrer">
                      Find on Google Scholar<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          ))}
          {related && related.length > 0 && (
            <div className="text-xs text-neutral-500">Check each one is peer reviewed and recent enough for your work.</div>
          )}
        </div>
      )}
    </div>
  );
}

type Tone = "indigo" | "teal" | "slate";

const TONES: Record<Tone, { idle: string; active: string; title: string; dot: string }> = {
  indigo: {
    idle: "border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-50",
    active: "border-indigo-600 bg-indigo-600 text-white",
    title: "text-indigo-900",
    dot: "bg-indigo-500",
  },
  teal: {
    idle: "border-teal-200 bg-white text-teal-800 hover:bg-teal-50",
    active: "border-teal-700 bg-teal-700 text-white",
    title: "text-teal-900",
    dot: "bg-teal-600",
  },
  slate: {
    idle: "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    active: "border-slate-700 bg-slate-700 text-white",
    title: "text-slate-900",
    dot: "bg-slate-500",
  },
};

function ToolButton({ tone, active, onClick, label, icon }: { tone: Tone; active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${active ? TONES[tone].active : TONES[tone].idle}`}
      aria-expanded={active}
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}

function PanelTitle({ tone, title, subtitle }: { tone: Tone; title: string; subtitle: string }) {
  return (
    <div className="grid gap-0.5">
      <div className={`flex items-center gap-2 font-semibold ${TONES[tone].title}`}>
        <span className={`h-2 w-2 rounded-full ${TONES[tone].dot}`} aria-hidden="true" />
        {title}
      </div>
      <div className="text-xs text-neutral-600">{subtitle}</div>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 text-neutral-600">
      <span className="h-3 w-3 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" aria-hidden="true" />
      {text}
    </div>
  );
}

function ErrorNote({ text }: { text: string }) {
  return <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-800">{text}</div>;
}

const ICON = "h-4 w-4 shrink-0";
function IconCard() {
  return (
    <svg className={ICON} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="3" width="14" height="14" rx="2" />
      <path d="M6.5 7.5h7M6.5 10.5h7M6.5 13.5h4" strokeLinecap="round" />
    </svg>
  );
}
function IconChat() {
  return (
    <svg className={ICON} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
    </svg>
  );
}
function IconLink() {
  return (
    <svg className={ICON} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="5.5" cy="10" r="2.5" />
      <circle cx="14.5" cy="5.5" r="2.5" />
      <circle cx="14.5" cy="14.5" r="2.5" />
      <path d="M7.7 8.9 12.3 6.6M7.7 11.1l4.6 2.3" />
    </svg>
  );
}

// The tutor writes simple Markdown: paragraphs, **bold**, *italic* and
// numbered or bulleted lists. Rendered as React elements (never as raw
// HTML), so nothing in a reply can inject markup into the page.
function inline(text: string, key: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={`${key}-${i}`} className="font-semibold text-neutral-900">{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={`${key}-${i}`}>{p.slice(1, -1)}</em>;
    return <span key={`${key}-${i}`}>{p}</span>;
  });
}

export function RichText({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className="grid gap-2 leading-relaxed">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim());
        if (lines.length > 0 && lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return (
            <ol key={bi} className="ml-5 grid list-decimal gap-1">
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""), `${bi}-${li}`)}</li>
              ))}
            </ol>
          );
        }
        if (lines.length > 0 && lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return (
            <ul key={bi} className="ml-5 grid list-disc gap-1">
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*[-*•]\s+/, ""), `${bi}-${li}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {inline(l, `${bi}-${li}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

// "Describe or argue?" replies start with "Verdict:". Shown as a coloured
// verdict, then the reasoning.
function isVerdict(text: string): boolean {
  return /^\s*\**Verdict:?\**/i.test(text);
}

const VERDICT_STYLE: { match: RegExp; label: string; cls: string }[] = [
  { match: /argues with/i, label: "Argues with the article", cls: "bg-emerald-100 text-emerald-900 border-emerald-300" },
  { match: /starts to argue/i, label: "Starts to argue", cls: "bg-sky-100 text-sky-900 border-sky-300" },
  { match: /describes/i, label: "Describes the article", cls: "bg-amber-100 text-amber-900 border-amber-300" },
];

function VerdictView({ text }: { text: string }) {
  const [first, ...rest] = text.trim().split("\n");
  const style = VERDICT_STYLE.find((v) => v.match.test(first));
  const body = rest.join("\n").replace(/^\s*\n/, "");
  return (
    <div className="grid gap-2">
      <div className={`w-fit rounded-full border px-3 py-1 text-sm font-semibold ${style?.cls ?? "border-neutral-300 bg-neutral-100"}`}>
        {style?.label ?? first.replace(/\**Verdict:?\**/i, "").trim()}
      </div>
      <RichText text={body.replace(/^(\**)(Why|Accuracy|Your next step):?(\**)/gim, "**$2:**")} />
    </div>
  );
}

function InsightsView({
  insights,
  basis,
  source,
  repositoryUrl,
}: {
  insights: InsightsCard;
  basis: Basis;
  source?: string | null;
  repositoryUrl?: string | null;
}) {
  const ctx = insights.context;
  const fromCore = basis === "full-text" && source === "core";
  return (
    <div className="grid gap-3">
      <div
        className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${
          basis === "full-text" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"
        }`}
      >
        {fromCore ? "Read from a repository copy" : basis === "full-text" ? "Read from the full text" : "Abstract only"}
      </div>
      <div className="text-xs text-neutral-600">{fromCore ? CORE_NOTE : BASIS_NOTE[basis]}</div>
      {repositoryUrl && (
        <a
          className="w-fit rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-900 hover:bg-emerald-100"
          href={repositoryUrl}
          target="_blank"
          rel="noreferrer"
        >
          Free copy found in a university repository: open it
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}

      <Block tone="indigo" title="What the study asked">{insights.researchQuestion}</Block>
      <Block tone="indigo" title="How it was done">{insights.approach}</Block>

      <div className="grid gap-1.5">
        <SectionLabel color="text-sky-800">Context: check it against your own case</SectionLabel>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Where", ctx.where],
            ["Who", ctx.who],
            ["Sector", ctx.sector],
            ["When", ctx.when],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg border border-sky-200 bg-white p-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">{k}</div>
              <div className={v === "Not stated" ? "italic text-neutral-500" : ""}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {insights.findings.length > 0 && (
        <Block tone="emerald" title="What the authors report">
          <ul className="ml-4 grid list-disc gap-1">
            {insights.findings.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </Block>
      )}
      {insights.strength && <Block tone="slate" title="How strong is this evidence?">{insights.strength}</Block>}
      {insights.limitations.length > 0 && (
        <Block tone="rose" title="Limitations the authors admit">
          <ul className="ml-4 grid list-disc gap-1">
            {insights.limitations.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </Block>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {insights.currency && <Block tone="slate" title="Is it recent enough?">{insights.currency}</Block>}
        {insights.whereToRead && <Block tone="slate" title="Where to read closely">{insights.whereToRead}</Block>}
      </div>
      {insights.questionsForYou.length > 0 && (
        <div className="grid gap-1.5 rounded-xl border-2 border-amber-300 bg-amber-50 p-3">
          <div className="font-semibold text-amber-900">Questions for you to answer</div>
          <ol className="ml-5 grid list-decimal gap-1.5 text-neutral-900">
            {insights.questionsForYou.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
          <span className="text-xs text-amber-900/80">
            Your answers to these are what turn a description of this article into an argument. Test them with
            Ask this article.
          </span>
        </div>
      )}
      <div className="text-xs italic text-neutral-500">
        Written by AI as a guide to reading the article, not a substitute for it. Do not copy it into your work. {CHECK_TAIL}
      </div>
    </div>
  );
}

const BLOCK_TONES = {
  indigo: { border: "border-l-indigo-400", label: "text-indigo-800" },
  emerald: { border: "border-l-emerald-500", label: "text-emerald-800" },
  rose: { border: "border-l-rose-400", label: "text-rose-800" },
  slate: { border: "border-l-slate-400", label: "text-slate-700" },
};

function Block({ tone, title, children }: { tone: keyof typeof BLOCK_TONES; title: string; children: React.ReactNode }) {
  return (
    <div className={`grid gap-1 rounded-lg border border-neutral-200 border-l-4 bg-white p-2.5 ${BLOCK_TONES[tone].border}`}>
      <SectionLabel color={BLOCK_TONES[tone].label}>{title}</SectionLabel>
      <div>{children}</div>
    </div>
  );
}

function SectionLabel({ color, children }: { color: string; children: React.ReactNode }) {
  return <strong className={`text-xs font-semibold uppercase tracking-wide ${color}`}>{children}</strong>;
}

export function scholarUrl(title: string): string {
  return `https://scholar.google.com/scholar?q=${encodeURIComponent(`"${title}"`)}`;
}
