import { notFound } from "next/navigation"
import { OG_SIZE, ogCard } from "@/lib/og"
import { formatDate, getPost } from "@/lib/writing"
import { postParams } from "@/lib/writing-params"

export const alt = "Writing by Kirk Wessman"
export const size = OG_SIZE
export const contentType = "image/png"

export function generateStaticParams() {
  return postParams()
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()
  return ogCard({
    theme: "dark",
    eyebrow: post.date ? `Writing · kirkwessman.com · ${formatDate(post.date)}` : "Writing · kirkwessman.com",
    title: post.title,
    subtitle: post.description || undefined,
    tiles: post.tiles,
    footerLeft: "Kirk Wessman",
    footerRight: "Solutions Engineer · Enterprise AI Systems",
  })
}
