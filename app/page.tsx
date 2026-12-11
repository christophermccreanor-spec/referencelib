"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { ToolTabs, ToolView } from "@/components/ToolTabs";
import { ProgressStrip } from "@/components/ProgressStrip";
import { Footer } from "@/components/Footer";
import { AdSlot } from "@/components/AdSlot";
import { EvidenceCard } from "@/components/EvidenceCard";
import { SavedReferencePanel, exportReferenceList } from "@/components/SavedReferencePanel";
import { ManualCitationForm } from "@/components/ManualCitationForm";
import { WelcomeTour } from "@/components/WelcomeTour";
import {
  CitationRecord,
  DecodedQuestion,
  EvidenceCardData,
  QualificationProfileId,
  REFERENCING_STYLE_LABELS,
  ReferencingStyle,
  SavedReference,
  VerifyAssessment,
  VerifyResponse,
} from "@/lib/types";
import { evidenceCardToCitationRecord } from "@/lib/citation/csl/adapter";
import { renderFullReference } from "@/lib/citation/csl/client";
import { auditCitations, CitationAuditResult } from "@/lib/citation/audit";
import {
  addSavedReference,
  createProject,
  deleteProject,
  exportReferencesToFile,
  getActiveProjectId,
  hasSeenIntro,
  importReferencesFromJson,
  listProjects,
  loadProjectName,
  loadSavedReferences,
  markIntroSeen,
  ProjectSummary,
  removeSavedReference,
  saveProjectName,
  setActiveProjectId,
} from "@/lib/storage/local-references";

// `placeholder` is shown as grey hint text only. It must never become the
// textarea's value: before 10 December 2026 switchView() copied it into the
// input, so "Find evidence for this paragraph" with an untouched box searched
// the literal words "Paste your own paragraph here." (returning a 2005 essay
// on plagiarism and an 1848 Lancet item), and a student who clicked into the
// box and typed got their paragraph appended to that hint, which corrupted
// the search terms. Only the question view starts with real text, its
// worked example (`example`), which the welcome tour tells students about.
const VIEW_COPY: Record<
  ToolView,
  { heading: string; help: string; label: string; placeholder: string; example?: string; action: string }
> = {
  question: {
    heading: "What is your assignment question?",
    help: "The tool identifies the command verb, academic level and evidence needed. It does not write your answer.",
    label: "Assignment question",
    placeholder: "Paste your assignment question here.",
    example: "Evaluate the influence of organisational culture on employee wellbeing and recommend two evidence-based interventions.",
    action: "Decode question",
  },
  paragraph: {
    heading: "Which paragraph needs evidence?",
    help: "Paste an argument you have already written. We aim to surface at least five relevant, freely readable, peer-reviewed sources. This does not judge whether your argument is well evidenced, that is still your assessor's call, and your own.",
    label: "Your paragraph",
    placeholder: "Paste your own paragraph here.",
    action: "Find evidence for this paragraph",
  },
  verify: {
    heading: "Which reference do you want to verify?",
    help: "Paste a full reference, a DOI or a title. Best accuracy comes from a DOI.",
    label: "Reference, DOI or title",
    placeholder: "Paste one reference, DOI or title here.",
    action: "Verify reference",
  },
  audit: {
    heading: "Check citations against your reference list",
    help: "Paste your assignment text in the first box and your reference list in the second. This checks author-surname-and-year matching only, for Harvard and APA style citations, it does not read the whole document for you and two different authors sharing a surname and year will be treated as a match.",
    label: "Assignment text",
    placeholder: "Paste your assignment text here, including its in-text citations.",
    action: "Run citation check",
  },
};

// The label a saved reference is filed under. Skips the "output requirement"
// component ("two evidence-based interventions"), which describes what the
// answer must contain rather than what the evidence is about.
function firstConceptLabel(decoded: DecodedQuestion | null): string | null {
  return decoded?.components.find((c) => c.type === "concept")?.label ?? null;
}

export default function Page() {
  const [view, setView] = useState<ToolView>("question");
  const [input, setInput] = useState(VIEW_COPY.question.example ?? "");
  const [qualification, setQualification] = useState<QualificationProfileId>("cipd-7");
  const [style, setStyle] = useState<ReferencingStyle>("harvard-cite-them-right");

  const [decoded, setDecoded] = useState<DecodedQuestion | null>(null);
  const [decoding, setDecoding] = useState(false);
  const [decodeError, setDecodeError] = useState<string | null>(null);

  const [results, setResults] = useState<EvidenceCardData[] | null>(null);
  // Articles with no free copy, listed below the free ones (10 December 2026).
  const [paywalled, setPaywalled] = useState<EvidenceCardData[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  // Editable search terms: the student can see and correct what the
  // decoder extracted before it is actually sent to the evidence search,
  // per blueprint section 5 ("editable search concepts"). Pre-filled from
  // the decoder's output but never forced, since the rule-based decoder
  // will occasionally get a phrase wrong and there was previously no way
  // for a student to fix that themselves.
  const [searchTermsInput, setSearchTermsInput] = useState("");
  const [sinceYear, setSinceYear] = useState("");

  const [auditReferenceList, setAuditReferenceList] = useState("");
  const [auditResult, setAuditResult] = useState<CitationAuditResult | null>(null);

  const [verifyResult, setVerifyResult] = useState<VerifyResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [paragraphResults, setParagraphResults] = useState<EvidenceCardData[] | null>(null);
  const [paragraphPaywalled, setParagraphPaywalled] = useState<EvidenceCardData[]>([]);
  const [paragraphMeetsTarget, setParagraphMeetsTarget] = useState(true);
  const [paragraphSearching, setParagraphSearching] = useState(false);
  const [paragraphError, setParagraphError] = useState<string | null>(null);
  // Read-before-copy gate: an evidence card's Save/Copy buttons unlock only
  // once its id is in this set, which only happens after the student clicks
  // Read free on that specific card. Cleared on every new paragraph search.
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());

  const [savedRefs, setSavedRefs] = useState<SavedReference[]>([]);
  const [projectName, setProjectName] = useState("My assignment");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState("");
  const [manualEntryOpen, setManualEntryOpen] = useState(false);
  const [importMessage, setImportMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [showTour, setShowTour] = useState(false);

  // Re-reads the active project's own saved references, name and the
  // project list itself. Called after every action that can change which
  // project is active or what is inside it (switching, creating, deleting,
  // renaming, saving, removing, importing), so the project dropdown and
  // its "(n saved)" counts never go stale against what is actually stored.
  function refreshProjectState() {
    setProjects(listProjects());
    setActiveProjectIdState(getActiveProjectId());
    setSavedRefs(loadSavedReferences());
    setProjectName(loadProjectName());
  }

  useEffect(() => {
    refreshProjectState();
    if (!hasSeenIntro()) setShowTour(true);
  }, []);

  function closeTour() {
    markIntroSeen();
    setShowTour(false);
  }

  function switchView(next: ToolView) {
    setView(next);
    setInput(VIEW_COPY[next].example ?? "");
    setDecoded(null);
    setResults(null);
    setDecodeError(null);
    setSearchError(null);
    setVerifyResult(null);
    setVerifyError(null);
    setParagraphResults(null);
    setParagraphError(null);
    setOpenedIds(new Set());
    setSearchTermsInput("");
    setSinceYear("");
    setAuditReferenceList("");
    setAuditResult(null);
  }

  async function handleDecode() {
    setDecoding(true);
    setDecodeError(null);
    setResults(null);
    try {
      const res = await fetch("/api/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: input, qualificationProfileId: qualification }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not decode the question.");
      const decodedQuestion = data as DecodedQuestion;
      setDecoded(decodedQuestion);
      setSearchTermsInput(decodedQuestion.searchTerms.join(", "));
    } catch (error) {
      setDecodeError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setDecoding(false);
    }
  }

  async function handleSearch() {
    if (!decoded) return;
    setSearching(true);
    setSearchError(null);
    try {
      const editedTerms = searchTermsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const terms = editedTerms.length
        ? editedTerms
        : decoded.searchTerms.length
        ? decoded.searchTerms
        : [decoded.question];
      const parsedYear = Number(sinceYear);
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          terms,
          sinceYear: sinceYear.trim() && Number.isFinite(parsedYear) ? parsedYear : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed.");
      setResults(data.results as EvidenceCardData[]);
      setPaywalled(Array.isArray(data.paywalled) ? (data.paywalled as EvidenceCardData[]) : []);
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setSearching(false);
    }
  }

  async function handleVerify() {
    if (!input.trim()) return;
    setVerifying(true);
    setVerifyError(null);
    setVerifyResult(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not verify this reference.");
      setVerifyResult(data as VerifyResponse);
    } catch (error) {
      setVerifyError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setVerifying(false);
    }
  }

  async function handleParagraphEvidence() {
    if (!input.trim()) return;
    setParagraphSearching(true);
    setParagraphError(null);
    setParagraphResults(null);
    setOpenedIds(new Set());
    try {
      const res = await fetch("/api/paragraph", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paragraph: input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not find evidence for this paragraph.");
      setParagraphResults(data.results as EvidenceCardData[]);
      setParagraphPaywalled(Array.isArray(data.paywalled) ? (data.paywalled as EvidenceCardData[]) : []);
      setParagraphMeetsTarget(Boolean(data.meetsTarget));
    } catch (error) {
      setParagraphError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setParagraphSearching(false);
    }
  }

  function handleAuditCitations() {
    setAuditResult(auditCitations(input, auditReferenceList));
  }

  function handleOpenReference(id: string) {
    setOpenedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  function handleSave(card: EvidenceCardData) {
    const next = addSavedReference(
      evidenceCardToCitationRecord(card),
      firstConceptLabel(decoded)
    );
    setSavedRefs(next);
    setProjects(listProjects());
  }

  async function handleCopyCitation(card: EvidenceCardData) {
    try {
      const text = await renderFullReference(evidenceCardToCitationRecord(card), style);
      await navigator.clipboard.writeText(text);
    } catch {
      // Low-stakes convenience copy: fail silently rather than interrupt
      // the student with an error for a clipboard action.
    }
  }

  function handleRemove(id: string) {
    setSavedRefs(removeSavedReference(id));
    setProjects(listProjects());
  }

  function handleAddManualCitation(record: CitationRecord) {
    const next = addSavedReference(record, firstConceptLabel(decoded));
    setSavedRefs(next);
    setProjects(listProjects());
    setManualEntryOpen(false);
  }

  function handleProjectNameChange(name: string) {
    setProjectName(name);
    saveProjectName(name);
    setProjects(listProjects());
  }

  function handleSwitchProject(id: string) {
    setActiveProjectId(id);
    refreshProjectState();
  }

  function handleCreateProject(name: string) {
    createProject(name);
    refreshProjectState();
  }

  function handleDeleteActiveProject() {
    const active = projects.find((p) => p.id === activeProjectId);
    const name = active ? `"${active.name}"` : "this project";
    const count = active?.referenceCount ?? 0;
    const confirmed = window.confirm(
      `Delete ${name} and its ${count} saved reference${count === 1 ? "" : "s"}? This cannot be undone. Export first if you want to keep a copy.`
    );
    if (!confirmed) return;
    deleteProject(activeProjectId);
    refreshProjectState();
  }

  function handleImportFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      const result = importReferencesFromJson(raw, savedRefs);
      setSavedRefs(result.merged);
      setProjects(listProjects());
      if (result.error) {
        setImportMessage({ text: result.error, isError: true });
      } else {
        const skippedNote = result.skippedCount > 0 ? `, ${result.skippedCount} already saved` : "";
        setImportMessage({ text: `Added ${result.addedCount} reference${result.addedCount === 1 ? "" : "s"}${skippedNote}.`, isError: false });
      }
    };
    reader.onerror = () => setImportMessage({ text: "Could not read that file. Please try again.", isError: true });
    reader.readAsText(file);
  }

  const copy = VIEW_COPY[view];
  const stepIndex = results ? 2 : decoded ? 1 : 0;

  return (
    <div>
      <Header savedCount={savedRefs.length} />
      <p className="mb-2 max-w-2xl text-sm text-neutral-700">
        Free evidence search and Harvard/APA referencing for every student, in any subject, so you spend less
        time chasing paywalled journals and more time thinking and writing. Evidence comes live from OpenAlex,
        Crossref, DOAJ and CORE, and the AI reading tools help you read it critically and build your own
        argument.
      </p>
      <button
        className="mb-4 text-xs font-medium text-primary-dark underline-offset-2 hover:underline"
        onClick={() => setShowTour(true)}
      >
        How this works
      </button>
      <span className="mx-2 text-xs text-neutral-400" aria-hidden="true">·</span>
      <Link href="/guide" className="mb-4 text-xs font-medium text-primary-dark underline-offset-2 hover:underline">
        Full student guide
      </Link>
      <ToolTabs active={view} onChange={switchView} />
      <ProgressStrip activeIndex={savedRefs.length > 0 ? 3 : stepIndex} />

      <div className="grid gap-4 lg:grid-cols-[2fr_0.85fr] lg:items-start">
        <main id="main-content" className="grid gap-4">
          <section className="panel">
            <div>
              <h2 className="text-base font-medium">{copy.heading}</h2>
              <div className="text-xs text-neutral-500">{copy.help}</div>
            </div>
            <label className="form-label">
              {copy.label}
              <textarea
                className="form-control min-h-[100px]"
                placeholder={copy.placeholder}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </label>
            {view === "audit" && (
              <label className="form-label">
                Reference list
                <textarea
                  className="form-control min-h-[100px]"
                  value={auditReferenceList}
                  onChange={(e) => setAuditReferenceList(e.target.value)}
                  placeholder="Paste your reference list here, one reference per line."
                />
              </label>
            )}
            {view === "question" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="form-label">
                  Qualification level
                  <select
                    className="form-control"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value as QualificationProfileId)}
                  >
                    <option value="cipd-3">CIPD Level 3</option>
                    <option value="cipd-5">CIPD Level 5</option>
                    <option value="cipd-7">CIPD Level 7</option>
                    <option value="undergraduate">Undergraduate</option>
                    <option value="postgraduate-diploma">Postgraduate diploma</option>
                    <option value="masters">Master&apos;s</option>
                    <option value="doctoral">Doctoral</option>
                  </select>
                </label>
                <label className="form-label">
                  Referencing style
                  <select
                    className="form-control"
                    value={style}
                    onChange={(e) => setStyle(e.target.value as ReferencingStyle)}
                  >
                    {Object.entries(REFERENCING_STYLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-label">
                  Evidence from year (optional)
                  <input
                    type="number"
                    inputMode="numeric"
                    className="form-control"
                    placeholder="e.g. 2018"
                    value={sinceYear}
                    onChange={(e) => setSinceYear(e.target.value)}
                  />
                </label>
              </div>
            )}
            <div className="flex items-center gap-3">
              {view === "question" && (
                <button className="btn btn-primary" onClick={handleDecode} disabled={decoding || !input.trim()}>
                  {decoding ? "Decoding..." : copy.action}
                </button>
              )}
              {view === "verify" && (
                <button className="btn btn-primary" onClick={handleVerify} disabled={verifying || !input.trim()}>
                  {verifying ? "Verifying..." : copy.action}
                </button>
              )}
              {view === "paragraph" && (
                <button className="btn btn-primary" onClick={handleParagraphEvidence} disabled={paragraphSearching || !input.trim()}>
                  {paragraphSearching ? "Searching..." : copy.action}
                </button>
              )}
              {view === "audit" && (
                <button
                  className="btn btn-primary"
                  onClick={handleAuditCitations}
                  disabled={!input.trim() || !auditReferenceList.trim()}
                >
                  {copy.action}
                </button>
              )}
              <span className="text-xs text-neutral-500">No account needed for evidence search or citations.</span>
            </div>
            {decodeError && (
              <div role="alert" className="text-sm text-red-600">
                {decodeError}
              </div>
            )}
            {verifyError && (
              <div role="alert" className="text-sm text-red-600">
                {verifyError}
              </div>
            )}
            {paragraphError && (
              <div role="alert" className="text-sm text-red-600">
                {paragraphError}
              </div>
            )}
          </section>

          {view === "audit" && auditResult && (
            <section className="panel">
              <h2 className="text-base font-medium">Citation check results</h2>
              <div className="text-xs text-neutral-500">
                Found {auditResult.citationCount} in-text citation{auditResult.citationCount === 1 ? "" : "s"} and{" "}
                {auditResult.referenceCount} reference{auditResult.referenceCount === 1 ? "" : "s"}, with{" "}
                {auditResult.matchedCount} matched by author surname and year.
              </div>
              {auditResult.unreferencedCitations.length === 0 && auditResult.uncitedReferences.length === 0 && (
                <div className="text-sm text-emerald-700">
                  Every in-text citation found a matching reference, and every reference found a matching
                  citation.
                </div>
              )}
              {auditResult.unreferencedCitations.length > 0 && (
                <div className="grid gap-1.5">
                  <strong className="text-sm">
                    Cited in the text but not found in your reference list
                  </strong>
                  {auditResult.unreferencedCitations.map((c, i) => (
                    <div key={i} className="text-sm text-neutral-700">
                      ({c})
                    </div>
                  ))}
                </div>
              )}
              {auditResult.uncitedReferences.length > 0 && (
                <div className="grid gap-1.5">
                  <strong className="text-sm">In your reference list but not cited in the text</strong>
                  {auditResult.uncitedReferences.map((r, i) => (
                    <div key={i} className="text-sm text-neutral-700">
                      {r}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {view === "paragraph" && paragraphResults && (
            <section className="panel">
              <h2 className="text-base font-medium">Evidence for your paragraph</h2>
              <div className="text-xs text-neutral-500">
                Free full text only. Preprints excluded by default. Open and read a source before you can save
                or copy its citation, that is the point: this finds candidates for you, it does not do the
                reading for you.
              </div>
              {!paragraphMeetsTarget && paragraphResults.length > 0 && (
                <div className="text-xs text-neutral-500">
                  Found {paragraphResults.length} freely readable source{paragraphResults.length === 1 ? "" : "s"}
                  {" "}for this paragraph, fewer than the five we aim for. Try a more specific paragraph, or
                  narrow it to one claim at a time, for a fuller list.
                </div>
              )}
              {paragraphResults.length === 0 && (
                <div className="text-sm text-neutral-500">
                  No open-access sources found for this paragraph. Try being more specific about the concept,
                  theory or construct your paragraph relies on.
                </div>
              )}
              {paragraphResults.map((card) => (
                <EvidenceCard
                  key={card.id}
                  card={card}
                  saved={savedRefs.some((r) => r.id === card.id)}
                  locked
                  opened={openedIds.has(card.id)}
                  onOpen={() => handleOpenReference(card.id)}
                  onSave={() => handleSave(card)}
                  onCopyCitation={() => handleCopyCitation(card)}
                />
              ))}
              <PaywalledList
                cards={paragraphPaywalled}
                render={(card) => (
                  <EvidenceCard
                    key={card.id}
                    card={card}
                    saved={savedRefs.some((r) => r.id === card.id)}
                    locked
                    opened={openedIds.has(card.id)}
                    onOpen={() => handleOpenReference(card.id)}
                    onSave={() => handleSave(card)}
                    onCopyCitation={() => handleCopyCitation(card)}
                  />
                )}
              />
            </section>
          )}

          {view === "verify" && verifyResult && (
            <section className="panel" aria-live="polite">
              <h2 className="text-base font-medium">Verification result</h2>
              {verifyResult.method === "doi" && (
                verifyResult.found ? (
                  <div className="grid gap-1.5">
                    <VerifyVerdictBanner assessment={verifyResult.assessment} viaDoi />
                    <div className="text-sm font-medium">{verifyResult.title ?? "Untitled"}</div>
                    <div className="text-xs text-neutral-500">
                      {verifyResult.authors?.length ? `${formatAuthorList(verifyResult.authors)} · ` : ""}
                      {verifyResult.journal ?? "Journal unknown"} · {verifyResult.year ?? "n.d."}
                      {verifyResult.doi ? ` · DOI: ${verifyResult.doi}` : ""}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-red-600">
                    No matching record found in Crossref for this DOI. Check the DOI is correct, or it may not
                    exist.
                  </div>
                )
              )}
              {verifyResult.method === "title-search" && (
                <div className="grid gap-2.5">
                  <VerifyVerdictBanner assessment={verifyResult.assessment} />
                  <div className="text-xs text-neutral-500">
                    No DOI was found in what you pasted, so this is based on a title search in Crossref. Adding
                    the DOI gives the most reliable check.
                  </div>
                  {verifyResult.candidates.length === 0 && (
                    <div className="text-sm text-neutral-500">No close matches found.</div>
                  )}
                  {verifyResult.candidates.length > 0 && (
                    <div className="text-xs font-medium text-neutral-600">
                      {verifyResult.best == null ? "Closest records in Crossref (none is a match)" : "Records in Crossref"}
                    </div>
                  )}
                  {verifyResult.candidates.slice(0, 3).map((c, i) => (
                    <div key={i} className="border-t border-neutral-200 pt-2 text-sm first:border-t-0 first:pt-0">
                      <div className="font-medium">
                        {c.title ?? "Untitled"}
                        {verifyResult.best === i && <span className="badge ml-2">Best match</span>}
                      </div>
                      <div className="text-xs text-neutral-500">
                        {c.authors?.length ? `${formatAuthorList(c.authors)} · ` : ""}
                        {c.journal ?? "Journal unknown"} · {c.year ?? "n.d."}
                        {c.doi ? ` · DOI: ${c.doi}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <AdSlot label="Advertising position 1 of 3: between input and decoded results." />

          {decoded && (
            <section className="panel">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-medium">Question decoded</h2>
                  <div className="text-xs text-neutral-500">{decoded.qualificationExpectation}</div>
                </div>
                <span className="badge">{decoded.bloomSequence.join(" → ") || "No verb detected"}</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="border-l-2 border-primary pl-2.5 text-sm">
                  <strong className="block text-sm">Command verbs</strong>
                  {decoded.commandVerbs.map((v) => v.verb).join(", ") || "None detected"}
                </div>
                <div className="border-l-2 border-primary pl-2.5 text-sm">
                  <strong className="block text-sm">Core concepts</strong>
                  {decoded.components.map((c) => c.label).join(", ") || "None detected"}
                </div>
              </div>
              {decoded.commandVerbs.some((v) => v.confidence === "institution-dependent") && (
                <div className="text-xs text-neutral-500">
                  {decoded.commandVerbs
                    .filter((v) => v.confidence === "institution-dependent")
                    .map((v) => `"${v.verb}": ${v.note}`)
                    .join(" ")}
                </div>
              )}
              <label className="form-label">
                Search terms (edit these if they look wrong before searching)
                <input
                  className="form-control"
                  value={searchTermsInput}
                  onChange={(e) => setSearchTermsInput(e.target.value)}
                />
              </label>
              <div className="flex items-center gap-3">
                <button className="btn btn-primary" onClick={handleSearch} disabled={searching}>
                  {searching ? "Searching..." : "Find free peer-reviewed evidence"}
                </button>
              </div>
              {searchError && (
                <div role="alert" className="text-sm text-red-600">
                  {searchError}
                </div>
              )}
            </section>
          )}

          {results && (
            <section className="panel">
              <h2 className="text-base font-medium">Verified evidence</h2>
              <div className="text-xs text-neutral-500">
                Free full text first. Preprints excluded by default. Each article has an AI reading card and a tutor to help
                you use it in your argument: they guide your reading, they do not replace it.
              </div>
              {results.length === 0 && (
                <div className="text-sm text-neutral-500">No open-access results found. Try editing the search terms.</div>
              )}
              {results.map((card) => (
                <EvidenceCard
                  key={card.id}
                  card={card}
                  saved={savedRefs.some((r) => r.id === card.id)}
                  onSave={() => handleSave(card)}
                  onCopyCitation={() => handleCopyCitation(card)}
                />
              ))}
              <PaywalledList
                cards={paywalled}
                render={(card) => (
                  <EvidenceCard
                    key={card.id}
                    card={card}
                    saved={savedRefs.some((r) => r.id === card.id)}
                    onSave={() => handleSave(card)}
                    onCopyCitation={() => handleCopyCitation(card)}
                  />
                )}
              />
            </section>
          )}

          <AdSlot label="Advertising position 2 of 3: shown after the evidence results." />
        </main>

        <SavedReferencePanel
          refs={savedRefs}
          projectName={projectName}
          onProjectNameChange={handleProjectNameChange}
          projects={projects}
          activeProjectId={activeProjectId}
          onSwitchProject={handleSwitchProject}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteActiveProject}
          style={style}
          onStyleChange={setStyle}
          onRemove={handleRemove}
          onExport={() => void exportReferenceList(savedRefs, style, projectName)}
          onExportJson={() => exportReferencesToFile(savedRefs, projectName)}
          onImportFile={handleImportFile}
          importMessage={importMessage}
          onOpenManualEntry={() => setManualEntryOpen(true)}
        />
      </div>

      {manualEntryOpen && (
        <ManualCitationForm
          style={style}
          onCancel={() => setManualEntryOpen(false)}
          onAdd={handleAddManualCitation}
        />
      )}

      {showTour && <WelcomeTour onClose={closeTour} />}

      <Footer />
    </div>
  );
}

function formatAuthorList(authors: string[]): string {
  if (authors.length <= 2) return authors.join(" and ");
  return `${authors[0]} et al.`;
}

// One plain-language verdict for Verify a reference (lib/verify/compare.ts).
function VerifyVerdictBanner({ assessment, viaDoi }: { assessment?: VerifyAssessment; viaDoi?: boolean }) {
  if (!assessment) {
    return viaDoi ? <span className="badge">Confirmed in Crossref</span> : null;
  }
  const differences = assessment.differences.length > 0 && (
    <ul className="ml-4 list-disc text-sm">
      {assessment.differences.map((d) => (
        <li key={d.field}>
          The {d.field} in your reference is <strong>{d.pasted}</strong>, but the published record says{" "}
          <strong>{d.record}</strong>.
        </li>
      ))}
    </ul>
  );
  switch (assessment.verdict) {
    case "match":
      return (
        <div className="grid gap-1 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          <strong>{viaDoi ? "Confirmed in Crossref." : "Found in Crossref."}</strong>
          <span>The details you pasted match the published record below.</span>
        </div>
      );
    case "match-with-differences":
      return (
        <div className="grid gap-1 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Found, but some details don&apos;t match.</strong>
          {differences}
          <span>Correct your reference to match the published record below.</span>
        </div>
      );
    case "possible-match":
      return (
        <div className="grid gap-1 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Possible match only.</strong>
          <span>
            A similar record exists, but the title is not close enough to be sure it is the same work. Check
            it against the source you actually read.
          </span>
          {differences}
        </div>
      );
    case "doi-mismatch":
      return (
        <div className="grid gap-1 rounded-md bg-red-50 p-3 text-sm text-red-800">
          <strong>The DOI belongs to a different work.</strong>
          <span>
            The DOI is real, but it points to the record below, not to the work your reference describes.
            Check the DOI against the source you read.
          </span>
        </div>
      );
    default:
      return (
        <div className="grid gap-1 rounded-md bg-red-50 p-3 text-sm text-red-800">
          <strong>Not found in Crossref.</strong>
          <span>
            No published record matches this reference. Crossref covers most journal articles, so if this is a
            journal article, check every detail: it may be wrong, or it may not exist (AI tools often invent
            plausible references). Books, reports, websites and CIPD publications are often not in Crossref,
            so for those, check the publisher&apos;s own page instead.
          </span>
        </div>
      );
  }
}

// Articles with no free copy, below the free results (added 10 December
// 2026), for the many students with no university or library access.
function PaywalledList({
  cards,
  render,
}: {
  cards: EvidenceCardData[];
  render: (card: EvidenceCardData) => React.ReactNode;
}) {
  if (cards.length === 0) return null;
  return (
    <div className="grid gap-3 border-t-2 border-amber-200 pt-3">
      <div className="grid gap-1">
        <h3 className="text-sm font-medium">Also relevant, but no free copy found</h3>
        <div className="text-xs text-neutral-500">
          These articles are behind a paywall. You can still get them legally: ask the author for a copy (most
          researchers are glad to send one), or open them through Google Scholar if you have a university or library
          login. The AI reading tools can only use their abstracts.
        </div>
      </div>
      {cards.map((card) => render(card))}
    </div>
  );
}
