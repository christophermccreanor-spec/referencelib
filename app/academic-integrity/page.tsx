import Link from "next/link";

export const metadata = { title: "Academic-integrity policy · ReferenceLib" };

export default function AcademicIntegrityPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/" className="btn btn-ghost">
        ← Back to ReferenceLib
      </Link>
      <div id="main-content" tabIndex={-1} className="panel mt-4">
        <h1 className="text-base font-medium">Academic-integrity policy</h1>

        <h2 className="text-sm font-medium">The line ReferenceLib keeps</h2>
        <p className="text-sm text-neutral-700">
          ReferenceLib is a research, reading and citation support tool. It keeps a firm, deliberate line between helping you find, understand and reference evidence, and doing your academic work for you.
        </p>

        <h2 className="text-sm font-medium">What ReferenceLib does</h2>
        <p className="text-sm text-neutral-700">
          Decodes an assignment question into its command verbs, academic level and the concepts that need evidence. Finds free, peer-reviewed research for a question or for a paragraph you have written yourself. Guides your reading of an article with an AI reading card that shows where the evidence is and asks you questions. Tutors you on one article at a time, answering from that article and questioning your claim, evidence, reasoning, context and counter-arguments. Tells you whether a sentence you wrote describes an article or argues with it. Verifies references against Crossref. Formats citations and references. Checks whether the citations in your text match your reference list.
        </p>

        <h2 className="text-sm font-medium">What ReferenceLib will not do</h2>
        <p className="text-sm text-neutral-700">
          Write, rewrite, improve or paraphrase any part of your assignment; its AI tools are built to refuse. Rewrite your own prose to disguise that artificial intelligence was used, or &quot;humanise&quot; generated text. Invent quotations, page numbers or sources. Decide your argument for you. Attach a source to your work that does not support the claim you are making. Generate a false declaration that no AI tool was used.
        </p>

        <h2 className="text-sm font-medium">Your responsibility</h2>
        <p className="text-sm text-neutral-700">
          You remain responsible for your own submission: for reading every source you cite, for checking that it genuinely supports the point you use it for, for checking page numbers against the published version, and for declaring your use of any tool, including ReferenceLib&apos;s AI reading tools, as your institution requires.
        </p>
      </div>
    </div>
  );
}
