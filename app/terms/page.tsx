import Link from "next/link";

export const metadata = { title: "Terms · ReferenceLib" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/" className="btn btn-ghost">
        ← Back to ReferenceLib
      </Link>
      <div id="main-content" tabIndex={-1} className="panel mt-4">
        <h1 className="text-base font-medium">Terms</h1>

        <h2 className="text-sm font-medium">What this tool is</h2>
        <p className="text-sm text-neutral-700">
          ReferenceLib is a free research, reading and citation support tool for students. It helps you find, read, question, verify and cite evidence. It does not write assignment answers, and using it does not remove your own responsibility to check every source and citation before you submit your work, as set out in the{" "}
          <Link href="/academic-integrity" className="underline">
            academic-integrity policy
          </Link>
          .
        </p>

        <h2 className="text-sm font-medium">Accuracy of automated labels</h2>
        <p className="text-sm text-neutral-700">
          Peer-review and verification labels come from automated checks against public databases (see{" "}
          <Link href="/how-verification-works" className="underline">
            How verification works
          </Link>
          ). They are not a guarantee that a particular institution or assessor will accept a given source. Full-text links point to lawful, open-access copies at the time they were checked; availability can change afterwards.
        </p>

        <h2 className="text-sm font-medium">The AI reading tools</h2>
        <p className="text-sm text-neutral-700">
          The AI reading card, Ask this article and Describe or argue? are produced by an AI model working from the article in question. They can be wrong. They are a guide to reading the article, not a source: check every point against the article itself, and never cite ReferenceLib or its AI. Use of the AI tools is subject to daily and monthly fair-use limits.
        </p>

        <h2 className="text-sm font-medium">No warranty</h2>
        <p className="text-sm text-neutral-700">
          ReferenceLib is provided free and as it is, without a guarantee of uninterrupted availability or complete accuracy. Report anything that looks wrong to{" "}
          <a href="mailto:christophermccreanor@gmail.com" className="underline">
            christophermccreanor@gmail.com
          </a>
          .
        </p>
        <p className="text-sm text-neutral-700">
          These terms are not a substitute for formal legal advice.
        </p>
      </div>
    </div>
  );
}
