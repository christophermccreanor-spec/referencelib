"use client";

import { useState } from "react";
import { EvidenceCardData } from "@/lib/types";
import { requestMessage } from "@/lib/article/request";

// See lib/article/request.ts for why this exists and how it works.

export function RequestCopy({ card, onUse }: { card: EvidenceCardData; onUse?: () => void }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const message = requestMessage(card);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      onUse?.();
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-2">
      <button
        className="inline-flex w-fit items-center rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Request a copy from the author
      </button>
      {open && (
        <div className="grid gap-2 rounded-md bg-amber-50 p-3 text-sm text-neutral-800">
          <div>
            <strong>How to ask for a copy.</strong> Most researchers are happy to email their article to a student who
            asks. Copy the message below, add your name and course, and send it from your own email.
          </div>
          <ol className="ml-4 list-decimal text-sm">
            <li>Copy the message.</li>
            <li>
              Open the article&apos;s page and look for the <em>corresponding author</em> and their email address,
              usually near the authors&apos; names. If it is not there, search for the author&apos;s university staff page.
            </li>
            <li>Send it, and be patient: replies can take a few days.</li>
          </ol>
          <textarea className="form-control min-h-[150px] text-xs" readOnly value={message} aria-label="Request message" />
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={copy}>
              {copied ? "Copied" : "Copy message"}
            </button>
            {card.doi && (
              <a className="btn" href={`https://doi.org/${card.doi}`} target="_blank" rel="noreferrer" onClick={onUse}>
                Open the article&apos;s page
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
