import Link from "next/link";

export const metadata = {
  title: "Student guide · ReferenceLib",
  description:
    "How to use ReferenceLib: find free peer-reviewed evidence, read it critically with the AI reading tools, build arguments rather than descriptions, and reference correctly in Harvard or APA.",
};

// The full student guide (added 11 December 2026). Every label quoted here
// is the exact text on the page, so students can follow it click by click.
// If a button or tab is renamed, update this page in the same change.

const CONTENTS: [string, string][] = [
  ["start", "What ReferenceLib is, and what it is not"],
  ["route", "The route through an assignment"],
  ["decode", "1. Decode your question"],
  ["find", "2. Find evidence"],
  ["paragraph", "3. Evidence my paragraph"],
  ["read", "4. Read the article"],
  ["card", "5. The AI reading card"],
  ["ask", "6. Ask this article"],
  ["argue", "7. Describe or argue?"],
  ["more", "8. More like this"],
  ["paywall", "9. Articles with no free copy"],
  ["save", "10. Save and reference"],
  ["manual", "11. Books, reports and websites"],
  ["verify", "12. Verify a reference"],
  ["check", "13. Check citations"],
  ["argument", "From describing to arguing"],
  ["limits", "Limits, privacy and honest use"],
  ["help", "When something goes wrong"],
];

export default function GuidePage() {
  return (
    <div id="top" className="mx-auto max-w-4xl px-4 py-6">
      <Link href="/" className="btn btn-ghost">
        ← Back to ReferenceLib
      </Link>

      <header id="main-content" tabIndex={-1} className="mt-4 grid gap-2 rounded-xl border border-primary/30 bg-primary-tint p-5">
        <h1 className="text-xl font-semibold text-primary-dark">Student guide</h1>
        <p className="text-sm text-neutral-800">
          ReferenceLib helps you find free, peer-reviewed research, read it properly, use it to build an argument,
          and reference it correctly. This guide explains every tool on the site: what it is for, how to use it
          step by step, and what to watch out for. It is free, it needs no account, and it works for any subject
          and any level of study.
        </p>
      </header>

      <nav aria-label="Guide contents" className="panel mt-4">
        <h2 className="text-sm font-semibold">Contents</h2>
        <ol className="grid gap-1 text-sm sm:grid-cols-2">
          {CONTENTS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="text-primary-dark hover:underline">
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Section id="start" title="What ReferenceLib is, and what it is not">
        <P>
          ReferenceLib is a research assistant, not a writing service. It finds sources you can read for free and
          legally, helps you understand them, and formats your references. It will not write any part of your
          assignment, and its AI tools are built to refuse if you ask them to.
        </P>
        <P>
          That is deliberate. Your assessor is not marking whether you found articles. They are marking whether
          you understood them and used them to support a reasoned argument of your own. The most common weakness
          in student work is description: telling the reader what an article says instead of showing what it
          proves, how strongly, and with what limits. Every tool here is designed to move you from describing
          research to arguing with it.
        </P>
        <Callout tone="amber" title="The one rule that matters">
          Read the article itself. The AI tools point you to the right parts and ask you the right questions,
          but the article is your source. Never cite ReferenceLib or its AI, and never copy AI text into your
          work.
        </Callout>
      </Section>

      <Section id="route" title="The route through an assignment">
        <P>Most students get the best results by working in this order:</P>
        <Steps
          items={[
            ["Decode the question", "so you know exactly what the task asks for and which concepts need evidence."],
            ["Find evidence", "and choose two or three recent, relevant articles, not ten."],
            ["Read each article", "using the AI reading card as a map, and answer its questions in your own notes."],
            ["Test your argument", "with Ask this article: bring your point and let the tutor question it."],
            ["Write", "your paragraph yourself, then check it with Describe or argue?."],
            ["Reference", "everything you used, and run Check citations before you submit."],
          ]}
        />
      </Section>

      <Section id="decode" title="1. Decode your question" tone="primary">
        <P>Start on the Find evidence tab. The box already holds a worked example; replace it with your own question.</P>
        <Steps
          items={[
            ["Paste your assignment question", "into the box labelled Assignment question."],
            ["Choose your Qualification level", "(for example Undergraduate, Master's or CIPD Level 7). This sets how much depth and evaluation the task expects."],
            ["Choose your Referencing style,", "either Harvard (Cite Them Right) or APA 7th edition. Use the one your institution requires."],
            ["Click Decode question.", ""],
          ]}
        />
        <P>
          You get the <B>command verbs</B> (such as evaluate, analyse or recommend) and what each one demands of you,
          and the <B>core concepts</B> that need evidence. A question that says evaluate wants a judgement weighed on
          evidence, not a summary. Read the decoded task before you search: it tells you what kind of evidence to look
          for.
        </P>
      </Section>

      <Section id="find" title="2. Find evidence" tone="primary">
        <Steps
          items={[
            ["Check the search terms", "the decoder suggests. Edit them if they miss a concept that matters to you."],
            ["Optionally set Evidence from year", "to narrow the results to more recent work. By default the site only shows research from roughly the last six years."],
            ["Click Find free peer-reviewed evidence.", ""],
          ]}
        />
        <P>
          Each result card shows the authors, year and journal, and badges that tell you how far you can trust it:{" "}
          <B>Peer reviewed, verified</B> means the journal is confirmed in the Directory of Open Access Journals;{" "}
          <B>Free full text</B> means you can read it now; <B>version of record</B> means the final published version.
          Free articles are listed first. Below them, under <B>Also relevant, but no free copy found</B>, you may see
          paywalled articles: see section 9 for how to get those.
        </P>
        <Callout tone="slate" title="Choose well, not widely">
          Two or three well-chosen, recent studies that you have actually read will support an argument far better
          than a long list of sources you have only skimmed. Prefer studies whose country, sector and sample are close
          to the case you are writing about.
        </Callout>
      </Section>

      <Section id="paragraph" title="3. Evidence my paragraph" tone="primary">
        <P>Use this when you have already written a paragraph and need sources to support it.</P>
        <Steps
          items={[
            ["Open the Evidence my paragraph tab.", ""],
            ["Paste a paragraph you wrote yourself", "into the box labelled Your paragraph."],
            ["Click Find evidence for this paragraph.", "The site picks out the key phrases and searches for matching research."],
          ]}
        />
        <P>
          On this tab, <B>Save reference</B> and <B>Copy reference</B> stay locked on each card until you have clicked{" "}
          <B>Read free</B> and opened that article. This is on purpose: a source you have not read cannot support your
          argument. The tool does not judge whether your paragraph is well evidenced. That judgement is yours and your
          assessor&apos;s.
        </P>
      </Section>

      <Section id="read" title="4. Read the article" tone="primary">
        <P>
          Click <B>Read free</B> to open the article in a new tab. You do not need to read every word, but you do need
          to read the parts that carry the evidence. Journal articles follow the same structure:
        </P>
        <Table
          rows={[
            ["Abstract", "A short overview. Useful for deciding whether to read on. Never enough on its own to cite with confidence."],
            ["Introduction", "Why the study was done and what it asks."],
            ["Method", "Who was studied, where, when and how. This decides whether the findings fit your case."],
            ["Findings or Results", "What the authors found. Quote or paraphrase from here."],
            ["Discussion", "What the authors think it means. This is interpretation, not evidence."],
            ["Limitations", "What the authors admit the study cannot show. Your best source of critical points."],
          ]}
        />
      </Section>

      <Section id="card" title="5. The AI reading card" tone="indigo">
        <P>
          Under every article you will find three buttons. The first, <B>AI reading card</B> (blue), gives you a
          structured guide to the article in about 20 seconds. It is a map for your reading, not a summary to copy.
        </P>
        <P>The card shows:</P>
        <Table
          rows={[
            ["What the study asked", "The research question in one sentence."],
            ["How it was done", "The type of study and how the data was gathered."],
            ["Context", "Where, who, sector and when, in four boxes. Compare each one with the case you are writing about."],
            ["What the authors report", "The main findings, with the page where each one appears."],
            ["How strong is this evidence?", "What makes it stronger or weaker as support for an argument."],
            ["Limitations the authors admit", "Taken from the article itself, with page references."],
            ["Is it recent enough?", "Whether you should pair it with more recent research."],
            ["Questions for you to answer", "Three questions in the yellow box. Answer them in your notes: your answers are the start of your argument."],
          ]}
        />
        <Callout tone="indigo" title="Read the label at the top of the card">
          <B>Read from the full text</B> means the AI read the whole article. <B>Abstract only</B> means no free full
          text could be read, so the card cannot speak to the method, results or limitations in detail.{" "}
          <B>Read from a repository copy</B> means the text came from a free university repository copy, which may be
          the authors&apos; accepted manuscript rather than the published version. Page numbers on the card are PDF
          pages: always check the printed page number in the article before you cite a page.
        </Callout>
      </Section>

      <Section id="ask" title="6. Ask this article" tone="teal">
        <P>
          The second button, <B>Ask this article</B> (green), opens a tutor that has read the article. It answers from
          the article, tells you where to look, and then asks you a question back. It will not write for you.
        </P>
        <Steps
          items={[
            ["Click Ask this article.", "Make sure Ask a question is selected."],
            ["Start with a suggested question", "such as What limitations do the authors admit?, or type your own in the box."],
            ["Bring your own point.", "The tutor is most useful when you tell it the claim you want to make, for example: I want to argue that hybrid working reduces staff turnover. Does this study support that?"],
            ["Answer its question", "in the box and continue the conversation. Click Start again to begin a fresh conversation."],
          ]}
        />
        <P>
          When you bring a claim, the tutor works through the parts of a sound argument with you: what exactly you are
          claiming, which finding supports it, why that finding supports it, whether the study&apos;s context matches
          your case, and what could challenge your point. These are explained in{" "}
          <a href="#argument" className="text-primary-dark underline">
            From describing to arguing
          </a>
          .
        </P>
        <Callout tone="teal" title="Good questions to ask">
          Does this study&apos;s context fit my case? What would this finding not support? What in this article could
          challenge my argument? Is this a finding or the authors&apos; opinion? Which part of the method limits how far
          I can generalise?
        </Callout>
      </Section>

      <Section id="argue" title="7. Describe or argue?" tone="violet">
        <P>
          Inside the Ask this article panel, switch to <B>Describe or argue?</B> (purple). Paste one sentence or a short
          passage you have written that uses the article, then click <B>Check my writing</B>.
        </P>
        <P>You get a coloured verdict and three short notes:</P>
        <Table
          rows={[
            ["Describes the article (amber)", "You are reporting what the article says. Your reader still does not know what it proves for your argument."],
            ["Starts to argue (blue)", "You link the finding to a point of your own, but the reasoning, context or limits are missing."],
            ["Argues with the article (green)", "You use a finding as evidence for your claim, explain why it supports it, and note its limits."],
          ]}
        />
        <P>
          The notes cover why you got that verdict, whether your sentence represents the article fairly, and one
          question to take it a level further. The tool does not rewrite your sentence. Revise it yourself and check it
          again.
        </P>
      </Section>

      <Section id="more" title="8. More like this" tone="slate">
        <P>
          The third button, <B>More like this</B> (grey), lists up to five related articles. It uses no AI. Free
          articles show <B>Read free</B>; others show <B>No free copy found</B> and a Google Scholar link. Use it to
          find a more recent study, a study from a context closer to yours, or one that reaches a different
          conclusion.
        </P>
      </Section>

      <Section id="paywall" title="9. Articles with no free copy">
        <P>
          Some important articles sit behind a publisher&apos;s paywall. ReferenceLib lists them below the free results,
          marked <B>No free copy found</B>, because you may still be able to read them legally:
        </P>
        <Steps
          items={[
            ["Request a copy from the author.", "Click the button, copy the message, add your name and course, and email it to the article's corresponding author. Their address is usually on the article's page; click Open the article's page to find it. Most researchers are glad to send their work to a student who asks."],
            ["Look for a repository copy.", "If the AI reading card shows Free copy found in a university repository, click it: that is a free, legal copy."],
            ["Use your library, if you have one.", "Click Find on Google Scholar. If you add your university or public library under Library links in Google Scholar's settings, Scholar shows a link to your library's copy."],
          ]}
        />
        <P>
          For these articles the AI tools can usually only read the abstract, and they say so. Do not cite the details
          of a study you have only seen the abstract of.
        </P>
      </Section>

      <Section id="save" title="10. Save and reference">
        <Steps
          items={[
            ["Click Save reference", "on an article you have read. It appears under My references."],
            ["Use Copy reference", "for the full entry for your reference list, or Copy in-text citation for the short form, such as (Edmondson, 1999), to place in your text."],
            ["Click Download reference list", "to get a Word file of your whole list, formatted in your chosen style."],
          ]}
        />
        <P>
          <B>Projects.</B> Keep each assignment separate with <B>+ New project</B>, and move between them with{" "}
          <B>Switch project</B>. Each project keeps its own references.
        </P>
        <Callout tone="amber" title="Your references are stored in this browser only">
          There is no account, so your saved references live in the browser you are using. Clearing your browser data
          deletes them. To keep a copy or move to another device, use <B>Export references</B> under Move this project
          to another device, then <B>Import references</B> on the other device. Download your reference list regularly.
        </Callout>
      </Section>

      <Section id="manual" title="11. Books, reports and websites">
        <P>
          The search finds journal articles. For anything else, click <B>+ Cite a source manually</B> in My references
          and choose the source type: Journal article, Book, Website, or Report (government, CIPD or international
          body).
        </P>
        <Steps
          items={[
            ["For a book, enter the ISBN", "and click Look up by ISBN to fill in the details automatically. Check them against the book."],
            ["Fill in every field you can", "from the source itself, not from memory. If the site cannot confirm a field, it asks you to check the source again."],
            ["Click Add source.", "It joins your reference list like any other."],
          ]}
        />
      </Section>

      <Section id="verify" title="12. Verify a reference">
        <P>
          Use the <B>Verify a reference</B> tab to check that a reference is real and correct, especially one you found
          elsewhere or one an AI tool suggested to you. AI chatbots often invent references that look convincing.
        </P>
        <Steps
          items={[
            ["Paste one reference, DOI or title", "into the box. A DOI gives the most reliable check."],
            ["Click Verify reference.", ""],
          ]}
        />
        <Table
          rows={[
            ["Confirmed in Crossref / Found in Crossref", "The details match the published record."],
            ["Found, but some details don't match", "The work exists, but your year or first author is wrong. Correct it to match the record shown."],
            ["Possible match only", "A similar record exists. Check it against the source you actually read."],
            ["The DOI belongs to a different work", "The DOI is real but points to another article. Check it."],
            ["Not found in Crossref", "If it is a journal article, treat it as suspect until you can find it. Books, reports, websites and many professional body publications are often not in Crossref: check those on the publisher's own page."],
          ]}
        />
      </Section>

      <Section id="check" title="13. Check citations">
        <P>Run this before you submit.</P>
        <Steps
          items={[
            ["Open the Check citations tab.", ""],
            ["Paste your assignment text", "including its in-text citations, into the first box, and your reference list into the second."],
            ["Click Run citation check.", "It lists in-text citations missing from your reference list, and references you never cited."],
          ]}
        />
        <P>
          It matches the first author&apos;s surname and the year, in Harvard and APA style. Two different authors with
          the same surname and year will be treated as a match, so it is a safety net, not a proofread.
        </P>
      </Section>

      <Section id="argument" title="From describing to arguing">
        <P>
          A useful way to build an argument comes from the philosopher Stephen Toulmin (Toulmin, 1958). A sound
          argument has parts, and descriptive writing usually stops after the first two. The tutor in Ask this
          article works through the same parts with you.
        </P>
        <Table
          rows={[
            ["Claim", "The point you are arguing. Make it specific enough to be wrong."],
            ["Evidence", "The finding that supports it: from which study, and where in that study."],
            ["Reasoning", "Why that finding supports your claim, rather than simply sitting next to it."],
            ["Context", "Whether the study's country, sector, sample and date match the case you are writing about."],
            ["Counter-argument", "What limits your claim: the study's own limitations, or research that disagrees."],
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Callout tone="amber" title="Describing">
            Edmondson (1999) found that psychological safety is important for team learning.
          </Callout>
          <Callout tone="emerald" title="Arguing">
            The case for investing in psychological safety rests on evidence that teams learn more when members feel
            safe to speak up (Edmondson, 1999). That evidence, however, comes from a single US manufacturer, so it
            supports the claim for similar settings more firmly than for a public-sector service.
          </Callout>
        </div>
        <P>
          The second version makes a claim, uses the finding as evidence for it, and judges how far that evidence
          stretches. These two sentences are an illustration of the difference only. Your own argument, in your own
          words, about your own case, is what earns the marks.
        </P>
        <P>
          <B>Older sources.</B> If a study is more than about five years old, say what has changed since, and pair it
          with recent research that confirms, extends or challenges it.
        </P>
      </Section>

      <Section id="limits" title="Limits, privacy and honest use">
        <ul className="ml-5 grid list-disc gap-1.5 text-sm text-neutral-800">
          <li>
            <B>Daily limits.</B> Each person can generate up to 40 reading cards and ask 30 tutor questions a day.
            Reading cards someone has already generated load instantly and do not count. The site also has a monthly
            limit; if it is reached, the AI tools pause and everything else keeps working.
          </li>
          <li>
            <B>AI can be wrong.</B> Check every point against the article. If the card and the article disagree, the
            article wins.
          </li>
          <li>
            <B>Privacy.</B> What you type into Ask this article or Describe or argue? is sent to Anthropic, the maker of
            the Claude AI model, to produce the answer. ReferenceLib does not keep your questions or your writing. Do
            not paste personal information or confidential workplace material. See the{" "}
            <Link href="/privacy" className="text-primary-dark underline">
              privacy notice
            </Link>
            .
          </li>
          <li>
            <B>Honest use.</B> Using these tools to find, understand and question research is good academic practice.
            Presenting AI output as your own work is not. Follow your institution&apos;s rules on AI, and see our{" "}
            <Link href="/academic-integrity" className="text-primary-dark underline">
              academic-integrity policy
            </Link>{" "}
            and{" "}
            <Link href="/ai-statement" className="text-primary-dark underline">
              AI statement
            </Link>
            .
          </li>
        </ul>
      </Section>

      <Section id="help" title="When something goes wrong">
        <Table
          rows={[
            ["No results, or irrelevant ones", "Edit the search terms: use two or three precise phrases, such as psychological safety and team learning, rather than a whole sentence."],
            ["The card says Abstract only", "No free full text could be read. Open the article if you can, and rely on the abstract only for what it actually states."],
            ["You have reached today's limit", "The limit resets within 24 hours. Keep reading the article in the meantime."],
            ["The AI tools are paused or busy", "Try again later. Search, saving, verifying and referencing all still work."],
            ["My saved references have gone", "They are stored in your browser. Check you are using the same browser and device, and import your exported file if you made one."],
            ["Something else is wrong", "Use the administrative contact page linked at the bottom of every page."],
          ]}
        />
      </Section>

      <div className="mt-6 flex justify-center">
        <Link href="/" className="btn btn-primary">
          Start using ReferenceLib
        </Link>
      </div>
    </div>
  );
}

// Section edge colours match the tools' colours on the main page. Set
// inline because the site's .panel style would override a utility class.
const TONE_BORDER: Record<string, string> = {
  primary: "#4a7c6f",
  indigo: "#6366f1",
  teal: "#0d9488",
  violet: "#7c3aed",
  slate: "#64748b",
  none: "#d4d4d4",
};

function Section({ id, title, tone = "none", children }: { id: string; title: string; tone?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel mt-4 scroll-mt-4" style={{ borderLeftWidth: 4, borderLeftColor: TONE_BORDER[tone] }}>
      <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
      {children}
      <a href="#top" className="w-fit text-xs text-neutral-500 hover:underline">
        Back to top
      </a>
    </section>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-neutral-800">{children}</p>;
}

function B({ children }: { children: React.ReactNode }) {
  return <strong className="font-semibold text-neutral-900">{children}</strong>;
}

function Steps({ items }: { items: [string, string][] }) {
  return (
    <ol className="grid gap-2 text-sm text-neutral-800">
      {items.map(([lead, rest], i) => (
        <li key={i} className="flex gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-white"
          >
            {i + 1}
          </span>
          <span>
            <B>{lead}</B> {rest}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Table({ rows }: { rows: [string, string][] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200">
      <table className="w-full text-left text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-t border-neutral-200 first:border-t-0">
              <th scope="row" className="w-1/3 bg-neutral-50 p-2.5 align-top font-semibold text-neutral-900">
                {k}
              </th>
              <td className="p-2.5 align-top text-neutral-800">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const CALLOUT: Record<string, string> = {
  amber: "border-amber-300 bg-amber-50 text-amber-950",
  indigo: "border-indigo-200 bg-indigo-50 text-indigo-950",
  teal: "border-teal-200 bg-teal-50 text-teal-950",
  slate: "border-slate-200 bg-slate-50 text-slate-900",
  emerald: "border-emerald-300 bg-emerald-50 text-emerald-950",
};

function Callout({ tone, title, children }: { tone: string; title: string; children: React.ReactNode }) {
  return (
    <div className={`grid gap-1 rounded-lg border p-3 text-sm ${CALLOUT[tone]}`}>
      <div className="font-semibold">{title}</div>
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}
