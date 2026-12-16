import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { formatDate, getPost } from "@/lib/writing"
import { postParams } from "@/lib/writing-params"
import { FEED_LINK, SITE_URL } from "@/lib/site-meta"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return postParams()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  // next.config.mjs rewrites unknown slugs to the 404 page before this runs; this covers anything that slips past.
  if (!post) notFound()
  return {
    title: post.title,
    description: post.description || undefined,
    alternates: { canonical: `/writing/${post.slug}`, types: FEED_LINK },
    openGraph: {
      title: post.title,
      description: post.description || undefined,
      url: `/writing/${post.slug}`,
      siteName: "Kirk Wessman",
      type: "article",
      publishedTime: post.date || undefined,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description || undefined },
  }
}

export default async function Post({ params }: Props) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const url = `${SITE_URL}/writing/${post.slug}`
  // No dateModified: posts don't record one. JSON.stringify drops the fields left undefined.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description || undefined,
    datePublished: post.date || undefined,
    author: { "@type": "Person", name: "Kirk Wessman", url: SITE_URL },
    url,
    mainEntityOfPage: url,
    image: `${url}/opengraph-image`,
  }

  return (
    <article className="pb-6 pt-28 sm:pt-32">
      <script
        type="application/ld+json"
        // \u003c keeps a "<" in the text from closing the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Link
        href="/writing"
        className="mb-7 inline-block text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Writing
      </Link>
      <h1 className="mb-3 max-w-[40rem] font-serif text-[40px] font-normal leading-[1.05] tracking-tight text-foreground sm:text-[44px]">
        {post.title}
      </h1>
      {post.subtitle && (
        <p className="mb-4 max-w-[40rem] text-lg leading-snug text-muted-foreground">{post.subtitle}</p>
      )}
      <p className="meta mb-10">
        {formatDate(post.date)}
        {post.draft && " · Draft"}
      </p>
      <div className="prose-body" dangerouslySetInnerHTML={{ __html: post.html }} />
    </article>
  )
}
