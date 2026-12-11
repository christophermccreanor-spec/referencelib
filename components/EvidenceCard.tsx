import { EvidenceCardData } from "@/lib/types";
import { ArticleTools, scholarUrl } from "@/components/ArticleTools";
import { RequestCopy } from "@/components/RequestCopy";

const PEER_REVIEW_LABEL: Record<EvidenceCardData["peerReview"], string> = {
  verified: "Peer reviewed, verified",
  likely: "Likely peer reviewed",
  unknown: "Peer-review status unknown",
};

export function EvidenceCard({
  card,
  onSave,
  onCopyCitation,
  saved,
  locked,
  opened,
  onOpen,
}: {
  card: EvidenceCardData;
  onSave: () => void;
  onCopyCitation: () => void;
  saved: boolean;
  // When true (Evidence my paragraph only), Save and Copy stay disabled
  // until the student has actually opened the free full text at least
  // once, so the tool cannot be used as a citation shortcut without
  // reading anything. Find Evidence never sets this.
  locked?: boolean;
  opened?: boolean;
  onOpen?: () => void;
}) {
  const mustReadFirst = Boolean(locked) && !opened;
  // No free copy (added 10 December 2026): shown below the free results with
  // a route to the article through the author or the student's own library.
  const paywalled = !card.fullTextUrl;

  return (
    <article className="grid gap-2 border-t border-neutral-200 pt-3 first:border-t-0 first:pt-0">
      <div className="text-sm font-medium">{card.title}</div>
      <div className="text-xs text-neutral-500">
        {card.authors.slice(0, 3).join(", ") || "Author unknown"}
        {card.authors.length > 3 ? " et al." : ""} · {card.journal ?? "Source unknown"} · {card.year ?? "n.d."}
        {card.doi ? ` · DOI verified` : ""}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="badge">{PEER_REVIEW_LABEL[card.peerReview]}</span>
        {/* Badge now reflects our own resolved link, not OpenAlex's work-level
            is_oa flag: a work can be "open access" somewhere while we still
            have no safe, working link to it (see lib/sources/openalex.ts),
            and showing the badge in that case is exactly what promised
            students a free read they then could not get. */}
        {card.fullTextUrl ? (
          <span className="badge">Free full text</span>
        ) : (
          <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
            No free copy found
          </span>
        )}
        <span className="badge">{card.version.replace(/-/g, " ")}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {card.fullTextUrl && (
          <a href={card.fullTextUrl} target="_blank" rel="noreferrer" className="btn" onClick={onOpen}>
            Read free
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
        {paywalled && (
          <a href={scholarUrl(card.title)} target="_blank" rel="noreferrer" className="btn" onClick={onOpen}>
            Find on Google Scholar
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
        <button className="btn" onClick={onSave} disabled={saved || mustReadFirst}>
          {saved ? "Saved" : "Save reference"}
        </button>
        <button className="btn" onClick={onCopyCitation} disabled={mustReadFirst}>
          Copy reference
        </button>
      </div>
      {paywalled && <RequestCopy card={card} onUse={onOpen} />}
      {mustReadFirst && (
        <div className="text-xs text-neutral-500">
          {paywalled
            ? "Get the article first, through Google Scholar, your library or its author. Save and copy unlock once you have opened one of these."
            : "Open and read the free full text first. Save and copy unlock once you have."}
        </div>
      )}
      <ArticleTools card={card} />
    </article>
  );
}
