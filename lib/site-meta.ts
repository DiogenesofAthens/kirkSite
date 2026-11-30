import type { Metadata } from "next"

/** The site-wide share card (app/opengraph-image.tsx). */
export const SITE_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Kirk Wessman" }

/**
 * Metadata for a top-level page. Next merges metadata shallowly, so a page that
 * sets its own openGraph or twitter object drops the root's image and card type
 * unless it repeats them. This keeps them on every page.
 */
export function pageMetadata(name: string, path: string): Metadata {
  const title = `${name} — Kirk Wessman`
  return {
    title: name,
    alternates: { canonical: path },
    openGraph: { title, url: path, siteName: "Kirk Wessman", type: "website", images: [SITE_OG_IMAGE] },
    twitter: { card: "summary_large_image", title, images: [SITE_OG_IMAGE.url] },
  }
}
