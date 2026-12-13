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

/** Current project slugs (lib/projects.ts). Each page used to live under /portfolio/<slug>. */
const PROJECT_SLUGS = ["portkey", "faretrader", "resourxe", "savethestate", "stattrack", "reopen", "pmp"]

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
  reactCompiler: true,
  cacheComponents: true,
  // Keeps full-page prefetch. With true, links prefetch one shared shell per route, and the
  // project and post pages read params outside <Suspense>, so their content would load on click.
  // Adopting it means moving those reads behind Suspense and adding prefetch={true} on links to them
  // (node_modules/next/dist/docs/01-app/02-guides/adopting-partial-prefetching.md). Next's next major
  // turns it on and removes this option.
  partialPrefetching: false,
}

export default nextConfig
