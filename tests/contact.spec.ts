import { expect, test, type Locator, type Route } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto("/")
  await page.getByRole("main").getByRole("button", { name: "Contact" }).click()
  const dialog = page.getByRole("dialog", { name: "Contact" })
  await dialog.getByLabel("Name").fill("Test Visitor")
  await dialog.getByLabel("Email").fill("visitor@example.com")
  await dialog.getByLabel("Message").fill("First message")
})

test("a wrong answer keeps the visitor's draft", async ({ page }) => {
  const dialog = page.getByRole("dialog")
  await dialog.getByRole("spinbutton").fill("0")
  await dialog.getByRole("button", { name: "Send" }).click()

  await expect(dialog.getByRole("alert")).toContainText("sum isn't right")
  await expect(dialog.getByLabel("Name")).toHaveValue("Test Visitor")
  await expect(dialog.getByLabel("Email")).toHaveValue("visitor@example.com")
  await expect(dialog.getByLabel("Message")).toHaveValue("First message")
})

async function prepareConfirmation(dialog: Locator) {
  const question = await dialog.getByText(/What is \d+ \+ \d+\?/).innerText()
  const [a, b] = question.match(/\d+/g)!.map(Number)
  await dialog.getByRole("spinbutton").fill(String(a + b))
  // The honeypot returns the normal confirmation without sending mail.
  await dialog.locator('[name="website"]').fill("example.com")
}

test("a confirmation appears in the dialog that sent the message", async ({ page }) => {
  const dialog = page.getByRole("dialog")
  await prepareConfirmation(dialog)
  await dialog.getByRole("button", { name: "Send" }).click()
  await expect(dialog.getByRole("status")).toContainText("Thank you for your message")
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
