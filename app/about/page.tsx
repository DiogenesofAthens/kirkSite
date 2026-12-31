import type { Metadata } from "next"
import { pageMetadata } from "@/lib/site-meta"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = pageMetadata("About", "/about")

export default function About() {
  return (
    <div className="pb-6 pt-28 sm:pt-32">
      <div className="mb-10 grid items-end gap-6 sm:grid-cols-[156px_1fr] sm:gap-8">
        <div className="relative aspect-[3/4] w-[156px] overflow-hidden">
          <Image
            src="/images/kirk_wessman.jpg"
            alt="Kirk Wessman"
            fill
            sizes="156px"
            className="object-cover object-top"
            loading="eager"
            fetchPriority="high"
          />
        </div>
        <div>
          <h1 className="mb-2 font-serif text-[40px] font-normal leading-[1.05] tracking-tight text-foreground">
            Kirk Wessman
          </h1>
          <p className="text-[15px] text-muted-foreground">
            Los Angeles, with a lot of time in San Francisco and New York
          </p>
        </div>
      </div>

      <div className="prose-body">
        <p>
          I’m a customer-facing solutions engineer. I spent the last seven-plus years at Conga, a top-two Salesforce
          ISV, in the space between enterprise customers and the product: cross-vertical, with the most depth in
          financial services, tech, and health and life sciences.
        </p>
        <p>
          I run the whole customer lifecycle, from commercial and technical discovery through solution design, the
          demo or proof of concept, and security review. The mandate, as I see it, is that the solution works in
          production, not just on a whiteboard. My focus extends well beyond signature. On a practical level, I own
          the customer’s usage curve. On a human level, I care whether they’re glad they bought it.
        </p>
        <p>
          For the last year I’ve also been building full-stack products solo, directing frontier coding agents
          through the whole dev cycle: architecture, API and data design, code review, and cloud deployment. They’re
          on the <Link href="/portfolio">Portfolio</Link> page.
        </p>
        <p>
          Before Conga, I spent six years at S&amp;P Global, owning pricing and go-to-market for enterprise API and
          data-feed products and gathering client feedback for the roadmap, then managing a portfolio of investment banking and private equity clients. I
          hold a B.S. Cum Laude in Business Administration from USC Marshall.
        </p>
      </div>
    </div>
  )
}
