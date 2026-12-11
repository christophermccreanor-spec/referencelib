import { EvidenceCardData } from "@/lib/types";

// "Request a copy from the author" (added 10 December 2026) for articles
// with no free copy. Most researchers are glad to send their own paper to a
// student who asks. Author email addresses are not in the open data, so the
// tool writes the request and opens the article's page, where the
// corresponding author's email is usually listed; the student sends it
// from their own email.
export function requestMessage(card: EvidenceCardData): string {
  const author = card.authors[0] ?? "Author";
  const where = [card.journal, card.year].filter(Boolean).join(", ");
  return `Dear ${author},

I am a student, and I found your article "${card.title}"${where ? ` (${where})` : ""} while researching for my studies. I do not have library access to it. Would you be willing to send me a copy for my private study?

Thank you for your time.

Kind regards,
[Your name]
[Your course and institution]`;
}
