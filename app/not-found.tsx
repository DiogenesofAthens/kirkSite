import type { Metadata } from "next"
import Link from "next/link"

// The root title template appends the site name. No canonical: a 404 shouldn't point at the home page.
export const metadata: Metadata = { title: "Not found", alternates: { canonical: null } }

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col justify-center pb-6 pt-28">
      <h1 className="mb-3 font-serif text-[44px] font-normal leading-none tracking-tight text-foreground">404</h1>
      <p className="mb-8 text-[17px] text-muted-foreground">This page doesn’t exist.</p>
      <p className="text-[15px]">
        <Link href="/" className="link">
          Return home
        </Link>
      </p>
    </div>
  )
}
