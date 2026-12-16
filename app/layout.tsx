import type React from "react"
import { Suspense } from "react"
import type { Metadata } from "next"
import { Inter, Playfair_Display } from "next/font/google"
import "./globals.css"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { ScrollToTop } from "@/components/scroll-to-top"
import { SiteNav } from "@/components/site-nav"
import { SiteFooter } from "@/components/site-footer"
import { LINKS } from "@/lib/projects"
import { FEED_LINK } from "@/lib/site-meta"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })
// Only the h1s use the serif, all at font-normal; one weight instead of the whole 400-900 variable font.
const playfair = Playfair_Display({ subsets: ["latin"], weight: "400", variable: "--font-serif" })

const title = "Kirk Wessman — Solutions Engineer, Enterprise AI Systems"
const description =
  "Customer-facing solutions engineer for enterprise AI systems: discovery, architecture, evals, and security review. Based in Los Angeles."

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Kirk Wessman",
  url: "https://kirkwessman.com",
  jobTitle: "Solutions Engineer",
  description:
    "Customer-facing solutions engineer for enterprise AI systems: discovery, architecture, evals, and security review.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Los Angeles",
    addressRegion: "CA",
    addressCountry: "US",
  },
  sameAs: [LINKS.github, LINKS.linkedin],
}

export const metadata: Metadata = {
  metadataBase: new URL("https://kirkwessman.com"),
  title: { default: title, template: "%s — Kirk Wessman" },
  description,
  alternates: { canonical: "/", types: FEED_LINK },
  authors: [{ name: "Kirk Wessman", url: "https://kirkwessman.com" }],
  // Listing icons here turns off Next's automatic tags for app/ icon files, so favicon.ico and the apple icon are named too.
  // sizes="32x32" on the .ico keeps browsers that read SVG on the SVG; the .ico is for everything else and for /favicon.ico requests.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/images/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  },
  openGraph: {
    title,
    description,
    url: "https://kirkwessman.com",
    siteName: "Kirk Wessman",
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description },
  // The site has its own dark theme; ask the Dark Reader extension not to repaint it.
  other: { "darkreader-lock": "true" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body className={`${inter.variable} ${playfair.variable} font-sans`}>
        {/* First stop for Tab: hidden until focused, then shown over the nav's top left. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus:shadow-md"
        >
          Skip to content
        </a>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <ScrollToTop />
          <SiteNav />
          <main id="main" className="px-6 sm:px-8">
            <div className="mx-auto max-w-3xl">{children}</div>
          </main>
          <SiteFooter />
          <Suspense fallback={null}>
            <Analytics />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  )
}
