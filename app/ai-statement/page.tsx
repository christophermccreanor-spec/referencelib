import Link from "next/link";

export const metadata = { title: "AI and technology-use statement · ReferenceLib" };

export default function AiStatementPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/" className="btn btn-ghost">
        ← Back to ReferenceLib
      </Link>
      <div id="main-content" tabIndex={-1} className="panel mt-4">
        <h1 className="text-base font-medium">AI and technology-use statement</h1>

        <h2 className="text-sm font-medium">Where ReferenceLib uses AI</h2>
        <p className="text-sm text-neutral-700">
          Three tools under each article use a language model (Claude, made by Anthropic): the AI reading card,
          Ask this article, and Describe or argue?. Everything else works without AI. The question decoder uses
          fixed rules. Evidence search and reference verification use the published records of OpenAlex,
          Crossref and DOAJ. Citations come from a citation-formatting engine (citeproc-js), not from AI. More
          like this uses OpenAlex&apos;s own list of related articles.
        </p>

        <h2 className="text-sm font-medium">What the AI tools are for</h2>
        <p className="text-sm text-neutral-700">
          They exist to help you read research and use it in your own argument, not to do that work for you.
          The reading card is a guide to reading an article: what it asked, how, with whom, what the authors
          found, the limitations they admit, and questions for you to answer. Ask this article is a tutor: it
          answers from the article, shows you where to look, and asks you questions back about your claim, your
          evidence, your reasoning, the study&apos;s context and what could challenge your point. Describe or
          argue? tells you whether a sentence you wrote describes an article or uses it to argue.
        </p>

        <h2 className="text-sm font-medium">What the AI tools will not do</h2>
        <p className="text-sm text-neutral-700">
          They will not write, rewrite, improve or paraphrase any part of your assignment, and they are built to
          refuse when asked. They work only from the article in front of them: the full text when a free copy can
          be read, otherwise the abstract, and they tell you which. AI can still make mistakes, so check
          everything against the article itself. The article is your source, not this tool, and you should
          never cite ReferenceLib or the AI as evidence.
        </p>

        <h2 className="text-sm font-medium">Your data</h2>
        <p className="text-sm text-neutral-700">
          What you type into Ask this article or Describe or argue? is sent to Anthropic to produce the answer.
          ReferenceLib does not keep your questions or your writing, and you do not need an account. Do not paste
          personal information, or anything from your workplace that is confidential.
        </p>

        <h2 className="text-sm font-medium">Fair use and limits</h2>
        <p className="text-sm text-neutral-700">
          The AI tools are free. To keep them free for everyone, each person has a daily limit, and the site has a
          monthly limit. If a limit is reached, the AI tools pause and everything else keeps working.
        </p>
      </div>
    </div>
  );
}
