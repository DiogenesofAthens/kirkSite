/** Posts from the previous version of the site; each now redirects to /portfolio. */
const RETIRED_POSTS = [
  "ai-hype",
  "api-product-lessons",
  "capability-overhang",
  "cut-cable",
  "discovery-is-architecture",
  "enterprise-contract-sales-processes",
  "future-of-saas-sales-2024",
  "government-contract-sales-processes",
  "groq-apps",
  "jules-developer",
  "optimizing-enterprise-tech-implementations",
  "speedtest-tracker",
  "universal-remote",
  "vibe-coding-with-claude",
]

import fs from "node:fs"

/**
 * Current project slugs, read from lib/projects.ts so this file can't fall behind it.
 * Each page used to live under /portfolio/<slug>.
 */
const PROJECT_SLUGS = [
  ...fs
    .readFileSync(new URL("./lib/projects.ts", import.meta.url), "utf8")
    .matchAll(/^\s*slug:\s*["']([^"']+)["']/gm),
].map((m) => m[1])
if (PROJECT_SLUGS.length === 0) throw new Error("next.config.mjs: found no `slug:` entries in lib/projects.ts")

/** Post slugs: content/writing/<slug>.md, skipping _-prefixed files as lib/writing.ts does. Drafts included. */
const POST_SLUGS = fs
  .readdirSync(new URL("./content/writing/", import.meta.url))
  .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
  .map((f) => f.slice(0, -3))

/**
 * Matches one path segment that isn't any of `known`. Used to send unknown project and post
 * slugs to the 404 page before the [slug] route renders: under Cache Components, notFound()
 * thrown in that route's blocking render leaves an empty HTML shell (right status, no nav or
 * text until JavaScript runs).
 */
function unknownSlug(known) {
  if (known.length === 0) return "[^/]+"
  const escaped = known.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  return `(?!(?:${escaped.join("|")})$)[^/]+`
}

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-Frame-Options", value: "DENY" },
  // Framing only. A script policy would also need to allow next-themes' and the JSON-LD's inline scripts.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }]
  },
  async redirects() {
    return [
      {
        source: "/oai",
        destination: "https://portkey-one.vercel.app/demo?provider=openai",
        permanent: false,
      },
      // Kirk's private fantasy-football board (a claude.ai artifact; owner-only, so the link alone shows nothing).
      { source: "/pffl", destination: "https://claude.ai/artifact/8yp8GWGGbYHCAP4mptrt9H", permanent: false },
      { source: "/my-expertise", destination: "/about", permanent: true },
      { source: "/recommendations", destination: "/about", permanent: true },
      ...RETIRED_POSTS.map((slug) => ({ source: `/portfolio/${slug}`, destination: "/portfolio", permanent: true })),
      ...PROJECT_SLUGS.map((slug) => ({ source: `/portfolio/${slug}`, destination: `/projects/${slug}`, permanent: true })),
      { source: "/projects", destination: "/portfolio", permanent: true },
      // :path* also matches /blog itself.
      { source: "/blog/:path*", destination: "/writing", permanent: true },
      { source: "/resources/:path*", destination: "/portfolio", permanent: true },
      { source: "/tools/:path*", destination: "/portfolio", permanent: true },
      { source: "/arcade", destination: "/", permanent: true },
      { source: "/clock", destination: "/", permanent: true },
      { source: "/launchpad", destination: "/", permanent: true },
      { source: "/sales-playbook/:path*", destination: "/", permanent: true },
      { source: "/downloads/:path*", destination: "/", permanent: true },
    ]
  },
  async rewrites() {
    // An _-prefixed path can't match an app route (private folder), so these render
    // app/not-found.tsx inside the root layout with a 404, as any unmatched URL does.
    return [
      { source: `/projects/:slug(${unknownSlug(PROJECT_SLUGS)})`, destination: "/_unknown-slug" },
      { source: `/writing/:slug(${unknownSlug(POST_SLUGS)})`, destination: "/_unknown-slug" },
    ]
  },
  reactCompiler: true,
  cacheComponents: true,
  // Keeps full-page prefetch. With true, links prefetch one shared shell per route, and the
  // project and post pages read params outside <Suspense>, so their content would load on click.
  // Adopting it means moving those reads behind Suspense and adding prefetch={true} on links to them
  // (node_modules/next/dist/docs/app/guides/adopting-partial-prefetching.md). Next's next major
  // turns it on and removes this option.
  partialPrefetching: false,
}

export default nextConfig
