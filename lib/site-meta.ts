import type { Metadata } from "next"

/** The site's origin, for absolute URLs in the feed and structured data. */
export const SITE_URL = "https://kirkwessman.com"

/** The site-wide share card (app/opengraph-image.tsx). */
export const SITE_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Kirk Wessman" }

/** The Writing feed (app/feed.xml/route.ts), titled like the /writing page. */
export const FEED_TITLE = "Writing — Kirk Wessman"

/**
 * <link rel="alternate" type="application/rss+xml"> for the head. A page that sets its own
 * alternates (every page with a canonical) replaces the root's, so each one includes this.
 */
export const FEED_LINK: NonNullable<Metadata["alternates"]>["types"] = {
  "application/rss+xml": [{ url: "/feed.xml", title: FEED_TITLE }],
}

/**
 * Metadata for a top-level page. Next merges metadata shallowly, so a page that
 * sets its own openGraph or twitter object drops the root's image and card type
 * unless it repeats them. This keeps them on every page.
 */
export function pageMetadata(name: string, path: string): Metadata {
  const title = `${name} — Kirk Wessman`
  return {
    title: name,
    alternates: { canonical: path, types: FEED_LINK },
    openGraph: { title, url: path, siteName: "Kirk Wessman", type: "website", images: [SITE_OG_IMAGE] },
    twitter: { card: "summary_large_image", title, images: [SITE_OG_IMAGE.url] },
  }
}
