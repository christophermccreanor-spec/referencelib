import type { Metadata } from "next";
import "./globals.css";

// Search-engine visibility. While NEXT_PUBLIC_PILOT_MODE is not set to
// "false", the site asks search engines not to index it (see also
// app/robots.ts). Set NEXT_PUBLIC_PILOT_MODE=false in Vercel to let
// students find ReferenceLib through search. It no longer controls any
// payment features: the site is free for every student.
const PILOT_MODE = process.env.NEXT_PUBLIC_PILOT_MODE !== "false";
const SITE_URL = "https://www.referencelib.com";
const DESCRIPTION =
  "Free for every student: find free peer-reviewed research, read it critically with AI reading tools that question your argument instead of writing it, and reference it in Harvard or APA.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ReferenceLib · free peer-reviewed evidence, critical reading and referencing",
  description: DESCRIPTION,
  robots: PILOT_MODE ? { index: false, follow: false } : { index: true, follow: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "ReferenceLib",
    title: "ReferenceLib · free for every student",
    description: DESCRIPTION,
    locale: "en_GB",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        {/* Hidden until it receives keyboard focus, then jumps a keyboard
            or screen-reader user straight to #main-content, past the
            header and tool tabs that repeat on every page (WCAG 2.4.1
            Bypass Blocks). */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-neutral-900 focus:shadow-lg"
        >
          Skip to main content
        </a>
        <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
      </body>
    </html>
  );
}
