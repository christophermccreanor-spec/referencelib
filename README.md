# ReferenceLib

A low-cost, one-page research tool that helps students decode an assignment
question against Bloom's taxonomy and command-verb analysis, find free
peer-reviewed evidence through OpenAlex, Crossref and DOAJ, and generate
proper Harvard (Cite Them Right) or APA 7th edition citations. Built with
Next.js 14 (App Router), TypeScript and Tailwind CSS.

Live at:

https://www.referencelib.com

This repository is connected to Vercel for deployment. Every push to `main`
builds and deploys automatically; there is no manual deploy step.

## What is built

- Rule-based question decoder (command verb, Bloom's stage sequence,
  qualification-level expectations, concept extraction, search terms). No
  AI call, no cost.
- Evidence search against OpenAlex, with peer-review status upgraded to
  "verified" via DOAJ, and DOI/title verification via Crossref. Preprints
  excluded by default.
- Real citation formatting via citeproc-js, using the official CSL styles
  for Harvard (Cite Them Right) and APA 7th edition. These are the only
  two styles supported; MLA, Vancouver and IEEE were deliberately removed
  (their style files were deleted on 11 December 2026) to keep the
  citation engine fast, reliable and low-token (see
  `planning/05-deployment-plan.md`, section 2, for the reasoning).
- Manual reference entry for books (with Open Library ISBN lookup),
  websites, and government/organisational reports, all stored as CSL-JSON.
- Local-only saved-reference list (browser local storage, no account, no
  server-side storage), with projects and export/import of a project's
  references as a file to move between devices.
- Word document export of a saved reference list (via the `docx` package),
  replacing the earlier plain-text download.
- A full student guide at `/guide` (every tool, step by step, with the
  exact on-screen labels), linked from the home page, footer and welcome
  pop-up. Update it whenever a button or tab is renamed.
- Nine footer pages: student guide, how verification works, free for
  every student (`/pricing`), methodology, academic integrity, AI
  statement, privacy, terms, and contact.
- Footer link to Buy Me a Coffee (buymeacoffee.com/christopheu3), plus a
  credit line for Dr Christopher Paul Andrew McCreanor with an active
  LinkedIn link.
- CORE (core.ac.uk) repository copies as a second route to full text,
  checked against the article title and cached for 30 days.
- Security headers (`next.config.mjs`), and `robots.txt` and
  `sitemap.xml` that follow `NEXT_PUBLIC_PILOT_MODE`.
- AI reading tools under every article (added 10 December 2026), built so
  students engage with research instead of being handed answers: an AI
  reading card (what the study asked, how, with whom, findings, the
  authors' own limitations, currency, and three questions for the
  student), an "Ask this article" tutor that works through claim,
  evidence, reasoning, context and counter-argument (Toulmin, 1958) and
  never writes assignment text, and a "Describe or argue?" check on the
  student's own sentence. Full text is read from the free PDF where one
  exists, otherwise the abstract, and the tool says which. Reading cards
  are cached per article for 90 days. A site-wide monthly spending cap
  (`AI_MONTHLY_BUDGET_USD`, default US$10; both AI tools run on Claude Haiku 5.5) and daily per-student limits
  are enforced through Upstash. Code: `lib/ai/`, `lib/article/`,
  `app/api/{article,insights,ask}`, `components/ArticleTools.tsx`.
- More like this: OpenAlex related works under each article, no AI.
- Paywalled articles listed below the free results, marked "No free copy
  found", with "Request a copy from the author" (a prewritten request and a
  link to the article page) and a Google Scholar link for students with a
  library login.

## Free for every student

ReferenceLib is free for every student, permanently, with no account and
no payment. It is funded by donations and clearly marked sponsor
advertisements. The earlier plan for a paid membership and its Paystack
checkout stub were removed on 11 December 2026.

## What is not built

- Any account or authentication system, by design: saved references stay
  in the student's browser and move between devices by export and import.

## Setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

- `CROSSREF_CONTACT_EMAIL` — your email, used for Crossref's polite pool.
  Free evidence search and citation verification work without this, but
  Crossref may rate-limit harder without it.
- Book ISBN lookups use Open Library, which is free and needs no key.
- `OPENALEX_API_KEY` — required as of February 2026, when OpenAlex
  retired its free mailto-only "polite pool". Without this key, evidence
  search shares a $0.10/day budget across every visitor. Free, 30-second
  signup at openalex.org, then copy the key from openalex.org/settings/api.
- `CORE_API_KEY` — optional. CORE works without it at 10 requests a
  minute; a free key from core.ac.uk/services/api raises the limit.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — rate limiting and
  caching. Not required for local development, but required in production
  for the AI tools, which stay off without them because the monthly cap is
  counted in Upstash.
- `ANTHROPIC_API_KEY` — switches on the AI reading tools. See
  `.env.example` for the budget, daily limit and model settings.

Then run the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Verifying the build yourself

```bash
npm install
npm run build
npm run lint
```

All three should complete with no errors. `next build` will show a
warning that the API routes disable static generation, which is expected:
they are dynamic by design.

## Deployment

Live on Vercel Hobby (free tier) at https://www.referencelib.com
(referencelib.com apex redirects to www; SSL provisioned automatically by
Vercel). This GitHub repository is connected to the `referencelib` Vercel
project, so a push to `main` triggers an automatic build and deploy — no
manual `vercel` commands needed.

`package-lock.json` is committed but Vercel does not require it to build;
`package.json` alone is sufficient. See `planning/05-deployment-plan.md`
for the full, current deployment procedure.

## Full project history and reasoning

See `planning/01-architecture-and-cost-model.md`,
`planning/02-blueprint.md`, `planning/03-pricing-and-ai-cost-model.md`,
`planning/04-go-live-checklist.md` and `planning/05-deployment-plan.md`
in the parent folder for the full reasoning behind every decision in this
build. Note: the `planning/` folder itself is not part of this repository
(it lives one level up, alongside `referencelib/`, and is not deployed).
