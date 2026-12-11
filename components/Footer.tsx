import Link from "next/link";

const LINKS: { label: string; href: string }[] = [
  { label: "Student guide", href: "/guide" },
  { label: "How verification works", href: "/how-verification-works" },
  { label: "Free for every student", href: "/pricing" },
  { label: "Source and licence methodology", href: "/methodology" },
  { label: "Academic-integrity policy", href: "/academic-integrity" },
  { label: "AI and technology-use statement", href: "/ai-statement" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Administrative contact", href: "/contact" },
];

export function Footer() {
  return (
    <footer className="mt-8 grid gap-3 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
      <div className="flex flex-wrap gap-4">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="text-neutral-700 hover:underline">
            {link.label}
          </Link>
        ))}
      </div>
      <div>This tool supports research and citation accuracy. It does not provide individual research support and does not write assignment answers.</div>
      <div className="flex flex-wrap items-center gap-3">
        {/* External links carry a visually hidden "(opens in a new tab)"
            suffix so screen-reader users get the same warning sighted
            users infer from context, per WCAG best practice around
            unexpected context changes (SC 3.2.5). */}
        <a
          href="https://www.buymeacoffee.com/christopheu3"
          target="_blank"
          rel="noreferrer"
          className="btn btn-ghost"
        >
          <span aria-hidden="true">☕</span> Support this project
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        {/* Removed 10 December 2026: "More ways to support development"
            linked to the private Lovable editor for the support page, so
            every visitor saw "You don't have access". Re-add it with the
            support page's published URL once it is live. */}
      </div>
      <div>
        Dr Christopher Paul Andrew McCreanor ·{" "}
        <a
          href="https://www.linkedin.com/in/christophermccreanor/"
          target="_blank"
          rel="noreferrer"
          className="text-neutral-700 underline underline-offset-2"
        >
          LinkedIn
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </footer>
  );
}
