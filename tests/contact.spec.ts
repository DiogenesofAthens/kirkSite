import { expect, test, type Locator, type Route } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto("/")
  await page.getByRole("main").getByRole("button", { name: "Contact" }).click()
  const dialog = page.getByRole("dialog", { name: "Contact" })
  await dialog.getByLabel("Name").fill("Test Visitor")
  await dialog.getByLabel("Email").fill("visitor@example.com")
  await dialog.getByLabel("Message").fill("First message")
})

test("a failed send keeps the visitor's draft", async ({ page }) => {
  // The test server runs without a Resend key, so a real send fails on the server.
  const dialog = page.getByRole("dialog")
  await dialog.getByRole("button", { name: "Send" }).click()

  await expect(dialog.getByRole("alert")).toContainText("Something went wrong")
  await expect(dialog.getByLabel("Name")).toHaveValue("Test Visitor")
  await expect(dialog.getByLabel("Email")).toHaveValue("visitor@example.com")
  await expect(dialog.getByLabel("Message")).toHaveValue("First message")
})

test("there's no arithmetic question", async ({ page }) => {
  await expect(page.getByRole("dialog").getByRole("spinbutton")).toHaveCount(0)
})

for (const [how, close] of [
  ["Escape", (dialog: Locator) => dialog.press("Escape")],
  ["the close button", (dialog: Locator) => dialog.getByRole("button", { name: "Close" }).click()],
] as const) {
  test(`closing with ${how} keeps the draft for the next open`, async ({ page }) => {
    const dialog = page.getByRole("dialog")
    await close(dialog)
    await expect(dialog).toBeHidden()

    await page.getByRole("main").getByRole("button", { name: "Contact" }).click()
    await expect(dialog.getByLabel("Name")).toHaveValue("Test Visitor")
    await expect(dialog.getByLabel("Email")).toHaveValue("visitor@example.com")
    await expect(dialog.getByLabel("Message")).toHaveValue("First message")
  })
}

test("the close button is at least 44 px square", async ({ page }) => {
  const box = await page.getByRole("dialog").getByRole("button", { name: "Close" }).boundingBox()
  expect(box?.width).toBeGreaterThanOrEqual(44)
  expect(box?.height).toBeGreaterThanOrEqual(44)
})

async function prepareConfirmation(dialog: Locator) {
  // The honeypot returns the normal confirmation without sending mail.
  await dialog.locator('[name="website"]').fill("example.com")
}

test("a confirmation appears in the dialog that sent the message", async ({ page }) => {
  const dialog = page.getByRole("dialog")
  await prepareConfirmation(dialog)
  await dialog.getByRole("button", { name: "Send" }).click()
  await expect(dialog.getByRole("status")).toContainText("Thank you for your message")
})

test("after a message is sent, the next open starts empty", async ({ page }) => {
  const dialog = page.getByRole("dialog")
  await prepareConfirmation(dialog)
  await dialog.getByRole("button", { name: "Send" }).click()
  await expect(dialog.getByRole("status")).toContainText("Thank you for your message")
  await dialog.getByRole("button", { name: "Close" }).click()

  await page.getByRole("main").getByRole("button", { name: "Contact" }).click()
  await expect(dialog.getByLabel("Name")).toHaveValue("")
  await expect(dialog.getByLabel("Message")).toHaveValue("")
})

test("a delayed confirmation cannot replace a reopened draft", async ({ page }) => {
  const dialog = page.getByRole("dialog")
  await prepareConfirmation(dialog)

  const pending = Promise.withResolvers<Route>()
  await page.route("/", (route) => {
    if (route.request().method() === "POST") pending.resolve(route)
    else return route.continue()
  })
  await dialog.getByRole("button", { name: "Send" }).click()
  const route = await pending.promise
  const response = await route.fetch()
  expect(await response.text()).toContain("Thank you for your message")

  await dialog.getByRole("button", { name: "Close" }).click()
  await page.getByRole("main").getByRole("button", { name: "Contact" }).click()
  await dialog.getByLabel("Message").fill("Second message")

  const finished = page.waitForEvent("requestfinished", (request) => request.method() === "POST")
  await route.fulfill({ response })
  await finished
  await expect(dialog.getByLabel("Name")).toBeEditable()
  await dialog.getByLabel("Name").fill("Another visitor")
  await expect(dialog.getByLabel("Message")).toHaveValue("Second message")
  await expect(dialog.getByRole("status")).toBeEmpty()
})
