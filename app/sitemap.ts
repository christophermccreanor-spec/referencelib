import type { MetadataRoute } from "next";

const BASE = "https://www.referencelib.com";
const PAGES = [
  "",
  "/guide",
  "/how-verification-works",
  "/pricing",
  "/methodology",
  "/academic-integrity",
  "/ai-statement",
  "/privacy",
  "/terms",
  "/contact",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: path === "" || path === "/guide" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/guide" ? 0.8 : 0.4,
  }));
}
