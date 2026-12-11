/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // citeproc (citeproc-js) ships its own hand-rolled string-based XML
  // parser. When webpack bundles and minifies it for a server route,
  // Terser mis-optimises CSL.parseXml's final `return _obj.children[0]`
  // down to an equivalent of `return [][0]` (always undefined), which
  // breaks every citation render with "Cannot read properties of
  // undefined (reading 'name')". Confirmed by direct comparison: the
  // identical style file and code render correctly under plain
  // `node -e` and `npx tsx`, and fail only once webpack/Terser have
  // processed the same file. Excluding citeproc from server bundling
  // makes Next.js load it via Node's native require() at runtime
  // instead, which uses the real, unmodified file and fixes it.
  experimental: {
    serverComponentsExternalPackages: ["citeproc"],
  },
  // Standard security headers (added 11 December 2026, from the site test's
  // security-headers check). No Content-Security-Policy yet: Next.js inline
  // scripts would need nonces, and a wrong policy breaks the page silently.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
