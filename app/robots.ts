import type { MetadataRoute } from "next";

// Matches the robots meta tag in app/layout.tsx: closed while
// NEXT_PUBLIC_PILOT_MODE is not "false", open to search engines after.
export default function robots(): MetadataRoute.Robots {
  const open = process.env.NEXT_PUBLIC_PILOT_MODE === "false";
  return open
    ? { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: "https://www.referencelib.com/sitemap.xml" }
    : { rules: { userAgent: "*", disallow: "/" } };
}
