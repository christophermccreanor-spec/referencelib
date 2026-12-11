import Link from "next/link";

export const metadata = { title: "Free for every student · ReferenceLib" };

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/" className="btn btn-ghost">
        ← Back to ReferenceLib
      </Link>
      <div id="main-content" tabIndex={-1} className="panel mt-4">
        <h1 className="text-base font-medium">Free for every student</h1>

        <h2 className="text-sm font-medium">Free, with no account and no payment</h2>
        <p className="text-sm text-neutral-700">
          Every part of ReferenceLib is free for every student, in any subject, at any level, anywhere: question decoding, evidence search, Evidence my paragraph, the AI reading card, Ask this article, Describe or argue?, reference verification, citation formatting, manual source entry and the citation check. There is no account to create and you will never be asked for payment details.
        </p>

        <h2 className="text-sm font-medium">Why it is free</h2>
        <p className="text-sm text-neutral-700">
          Millions of students have no access to research through a university or library, and paywalls should not decide who can learn to argue well from evidence. ReferenceLib is built to stay free so that any student can find research they are allowed to read, understand it, and use it properly.
        </p>

        <h2 className="text-sm font-medium">How it is paid for</h2>
        <p className="text-sm text-neutral-700">
          Running the site costs money, mainly for the AI reading tools. It is funded by donations, through the Support this project link at the bottom of every page, and by clearly marked sponsor advertisements in the spaces labelled Advertisement. Sponsors never influence which research appears, how it is ranked, or what the AI tools say.
        </p>

        <h2 className="text-sm font-medium">Fair-use limits on the AI tools</h2>
        <p className="text-sm text-neutral-700">
          So that the AI tools stay available to everyone, each person can generate a set number of reading cards and ask a set number of tutor questions each day, and the site has a monthly limit. When a limit is reached the AI tools pause and everything else keeps working. Search, verification and referencing have no limits beyond normal fair use.
        </p>
      </div>
    </div>
  );
}
