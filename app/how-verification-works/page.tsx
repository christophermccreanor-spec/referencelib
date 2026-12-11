import Link from "next/link";

export const metadata = { title: "How verification works · ReferenceLib" };

export default function HowVerificationWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/" className="btn btn-ghost">
        ← Back to ReferenceLib
      </Link>
      <div id="main-content" tabIndex={-1} className="panel mt-4">
        <h1 className="text-base font-medium">How verification works</h1>

        <h2 className="text-sm font-medium">Automated checks against public databases</h2>
        <p className="text-sm text-neutral-700">
          Every verification label in ReferenceLib is an automated comparison against a public scholarly database. Nothing is verified by a person, and no verification label comes from an AI model. Here is exactly what each label means and where it comes from.
        </p>

        <h2 className="text-sm font-medium">Evidence search results</h2>
        <p className="text-sm text-neutral-700">
          Results in Find evidence and Evidence my paragraph come from OpenAlex, a free, open scholarly index. Each result carries a peer-review label. &quot;Likely peer reviewed&quot; is based on the source type OpenAlex records for the journal. It is upgraded to &quot;Peer reviewed, verified&quot; only when DOAJ, the Directory of Open Access Journals, lists the journal under the same ISSN (its international serial number), or, where no ISSN is known, under exactly the same title. Preprints and theses are excluded from results by default, and a source with unknown peer-review status is never shown as verified.
        </p>

        <h2 className="text-sm font-medium">Free full text and repository copies</h2>
        <p className="text-sm text-neutral-700">
          &quot;Free full text&quot; links to a lawful open-access copy found by OpenAlex. When that copy cannot be read, ReferenceLib looks for a repository copy through CORE, which gathers open-access copies from university and subject repositories. Every copy is checked against the article&apos;s title before the AI tools use it, and a repository copy is labelled as possibly the authors&apos; accepted manuscript rather than the published version.
        </p>

        <h2 className="text-sm font-medium">Reference verification</h2>
        <p className="text-sm text-neutral-700">
          Verify a reference compares what you paste with Crossref, the official DOI registration database publishers use, and gives a verdict: a match; a match with differences, naming the field (such as the year or first author) that does not agree with the published record; a possible match only; not found; or a DOI that belongs to a different work. A DOI gives the most reliable check. Without one, the tool searches Crossref by title and says so, since a title match is lower confidence than a DOI match.
        </p>

        <h2 className="text-sm font-medium">What this does not do</h2>
        <p className="text-sm text-neutral-700">
          A verified label confirms a source exists in these public databases and meets the stated evidence criteria. It does not guarantee that a specific assessor, module or institution will accept the source, and it does not check whether the source actually supports the point you are using it for. That judgement stays yours.
        </p>
      </div>
    </div>
  );
}
