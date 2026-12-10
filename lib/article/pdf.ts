import { extractText, getDocumentProxy } from "unpdf";

// Text of each page of a PDF, in order. unpdf bundles a serverless build of
// PDF.js, so this runs inside a Vercel function without native packages.
export async function extractPdfPages(data: Uint8Array): Promise<string[]> {
  const pdf = await getDocumentProxy(data);
  const { text } = await extractText(pdf, { mergePages: false });
  return Array.isArray(text) ? text : [text];
}
