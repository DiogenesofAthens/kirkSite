import { FEED_TITLE, SITE_URL } from "@/lib/site-meta"
import { getPosts } from "@/lib/writing"

/**
 * RSS 2.0 feed of published posts, at /feed.xml. It reads only the posts on disk, never the
 * request or the clock, so Next prerenders it at build like the sitemap.
 */
export function GET() {
  const posts = getPosts()
  const items = posts.map((p) => {
    const url = `${SITE_URL}/writing/${p.slug}`
    const pubDate = rfc822(p.date)
    return [
      "    <item>",
      `      <title>${xml(p.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      p.description && `      <description>${xml(p.description)}</description>`,
      pubDate && `      <pubDate>${pubDate}</pubDate>`,
      "      <dc:creator>Kirk Wessman</dc:creator>",
      "    </item>",
    ]
      .filter(Boolean)
      .join("\n")
  })
  // Posts are newest first, so the latest post date stands in for the build date.
  const lastBuildDate = posts.length > 0 ? rfc822(posts[0].date) : ""

  const body = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">`,
    "  <channel>",
    `    <title>${xml(FEED_TITLE)}</title>`,
    `    <link>${SITE_URL}/writing</link>`,
    // The post share cards' alt text.
    "    <description>Writing by Kirk Wessman</description>",
    "    <language>en-us</language>",
    `    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>`,
    lastBuildDate && `    <lastBuildDate>${lastBuildDate}</lastBuildDate>`,
    ...items,
    "  </channel>",
    "</rss>",
  ]
    .filter((line) => line !== "")
    .join("\n")

  return new Response(`${body}\n`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })
}

/** Text for an XML element: escape markup characters and drop control characters XML 1.0 forbids. */
function xml(s: string) {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

/** "2026-10-14" → "Wed, 14 Oct 2026 12:00:00 GMT" (noon UTC, as formatDate reads dates); "" if missing or invalid. */
function rfc822(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`)
  return iso && !Number.isNaN(d.getTime()) ? d.toUTCString() : ""
}
