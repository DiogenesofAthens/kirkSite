import { expect, test, type Page } from "@playwright/test"

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))

for (const viewport of [
  { width: 390, height: 700 },
  { width: 1280, height: 800 },
]) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport })

    test("a project opens at the top, and Back returns to the same place on Portfolio", async ({ page }) => {
      await page.goto("/portfolio")
      const link = page.getByRole("main").locator('a[href="/projects/savethestate"]')
      // Put the link mid-screen, clear of the fixed nav. Playwright's click() scrolls a link that's
      // offscreen or under the nav before clicking, which would move the position Back restores.
      await link.evaluate((a) => window.scrollTo(0, a.getBoundingClientRect().top + window.scrollY - 300))
      const before = await scrollY(page)
      expect(before).toBeGreaterThan(200)

      await link.click()
      await expect(page).toHaveURL(/\/projects\/savethestate$/)
      await expect.poll(() => scrollY(page)).toBe(0)

      await page.goBack()
      await expect(page).toHaveURL(/\/portfolio$/)
      await expect.poll(async () => Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(2)
      // …and stays there once late effects have run (a scroll-to-top on path change would land here).
      await page.waitForTimeout(500)
      expect(Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(2)
    })
  })
}
