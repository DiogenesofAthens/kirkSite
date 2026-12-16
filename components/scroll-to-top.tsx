"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

/**
 * Scrolls to the top when the path changes. Checked Dec 2026 (Next 16.5, next start, Chromium,
 * normal and 6x-throttled CPU): on Back it runs before the browser restores the scroll position,
 * so Back lands in the same place with or without it, and Next already brings a new page's top
 * into view on forward navigation.
 */
export function ScrollToTop() {
  const pathname = usePathname()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}
