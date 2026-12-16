import Link from "next/link"
import { NavLinks } from "@/components/nav-links"
import { ThemeToggle } from "@/components/theme-toggle"
import { getPosts } from "@/lib/writing"

export function SiteNav() {
  const hasWriting = getPosts().length > 0

  return (
    <nav className="glass-nav fixed inset-x-0 top-0 z-50">
      <div className="px-6 sm:px-8">
        {/* Phones: name and theme toggle on the first row, links on their own row so none are cut off.
            sm and up: one row, links and toggle on the right.
            The toggle is in the markup twice, one copy per layout, so Tab follows what's on screen
            at every width; the copy that's display:none can't take focus. */}
        <div className="mx-auto grid max-w-3xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 py-3 sm:flex sm:h-16 sm:justify-between sm:gap-5 sm:py-0">
          <Link
            href="/"
            className="justify-self-start whitespace-nowrap text-[15px] font-medium tracking-[-0.005em] text-foreground"
          >
            Kirk Wessman
          </Link>
          <div className="flex justify-end sm:hidden">
            <ThemeToggle />
          </div>
          <NavLinks hasWriting={hasWriting} className="col-span-2 sm:ml-auto" />
          <div className="hidden sm:flex">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </nav>
  )
}
