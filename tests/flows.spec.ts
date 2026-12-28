import { test, expect, type Page } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { TOTP } from "otpauth"
import { randomUUID } from "node:crypto"

function provision(name: string, role: string) {
  const output = execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/add-staff.ts", name, role],
    {
      encoding: "utf8",
      env: { ...process.env, CARE_E2E: "1" },
    },
  )
  const password = output.match(/Password: (\S+)/)![1]
  const secret = output.match(/key: (\S+)/)![1]
  return async (page: Page) => {
    await page.goto("/admin")
    await page.getByLabel("Username").fill(name)
    await page.getByLabel("Password").fill(password)
    await page.getByLabel("Authenticator code").fill(new TOTP({ secret }).generate())
    await page.getByRole("button", { name: "Sign in" }).click()
    await expect(page.getByRole("heading", { name: "Staff workspace" })).toBeVisible()
  }
}
test("doctor search to consent, assignment, follow-up and audit", async ({ page, browser }) => {
  const problems: string[] = []
  page.on("pageerror", (e) => problems.push(e.message))
  await page.goto("/")
  await page.getByLabel("Name or specialty").fill("dental")
  await page.getByLabel("City", { exact: true }).selectOption("Vadodara")
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await expect(page.locator(".providerCard")).toHaveCount(1)
  await page.locator(".providerCard").click()
  await page.getByText("Request consultation").click()
  await expect(page.getByLabel("Healthcare service")).toHaveValue("dentistry")
  await expect(page.getByLabel("Preferred city")).toHaveValue("Vadodara")
  await page.getByLabel("Full name").fill("Preview Person")
  await page.getByLabel("Country of residence").selectOption("GB")
  await expect(page.getByLabel("Dialling code")).toHaveValue("+44")
  await page.getByLabel("Email address").fill("preview@example.com")
  await page.getByRole("checkbox").check()
  await page.getByText("Submit enquiry").click()
  const ref = page.locator(".success strong")
  await expect(ref).toHaveText(/^CR-[A-F0-9]{12}$/)
  const reference = await ref.innerText()
  const login = provision("manager", "admin")
  const coordinate = provision("coordinator", "coordinator")
  const second = await browser.newPage()
  await coordinate(second)
  await expect(second.getByText("No enquiries here yet")).toBeVisible()
  await second.goto("/admin?case=" + reference)
  await expect(second.getByText("Enquiry unavailable.")).toBeVisible()
  await login(page)
  await page.getByText(reference).click()
  await expect(page.getByText("Preview Person")).toBeVisible()
  await page.getByLabel("Assigned to").selectOption("coordinator")
  await page.getByLabel("Stage").selectOption("Contacted")
  await page.getByText("Save changes").click()
  await expect(page.getByText("Changes saved.")).toBeVisible()
  await second.reload()
  await expect(second.getByLabel("Stage")).toHaveValue("Contacted")
  await expect(second.getByLabel("Assigned to")).toHaveCount(0)
  await second.getByLabel("Stage").selectOption("Follow-up")
  await second.getByText("Save changes").click()
  await expect(second.getByText("Changes saved.")).toBeVisible()
  await page.getByText("Save changes").click()
  await expect(page.getByRole("main").getByRole("alert")).toContainText("changed")
  await page.getByText("Audit").click()
  await expect(page.getByText(/case Follow-up/)).toBeVisible()
  await page.getByText("Sign out").click()
  await expect(page.getByRole("heading", { name: "Staff sign in" })).toBeVisible()
  await second.getByLabel("Stage").selectOption("Withdrawn")
  await second.getByText("Save changes").click()
  await expect(second.getByText(/Consent withdrawn/)).toBeVisible()
  await expect(second.getByLabel("Stage")).toHaveCount(0)
  await second.close()
  expect(problems).toEqual([])
})
test("hospital search, filters and small-screen navigation", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto("/")
  await page.getByLabel("Open menu").click()
  await page.getByRole("button", { name: "Specialties" }).click()
  await page.locator(".specialMenu").getByText("Cardiology").click()
  await expect(page.getByRole("heading", { name: "Cardiology" })).toBeVisible()
  await page.goto("/")
  await page.getByLabel("Search for").selectOption("hospitals")
  await page.getByLabel("City", { exact: true }).selectOption("Surat")
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await expect(page).toHaveURL(/hospitals/)
  await expect(page.locator(".providerCard")).toHaveCount(1)
  await page.getByLabel("Verified only").check()
  await page.getByText("Apply filters").click()
  await expect(page.getByText("No matching hospitals")).toBeVisible()
  await page.getByText("Clear all").click()
  await expect(page.locator(".providerCard")).toHaveCount(4)
  await page.locator(".providerCard").first().click()
  await expect(page.getByText(/Fictional example/)).toBeVisible()
})
test("invalid intake and idempotent retries", async ({ request, baseURL }) => {
  const body = {
    name: "Preview Person",
    country: "GB",
    email: "example@example.com",
    channel: "Email",
    time: "Any time",
    timezone: "Europe/London",
    arrival: "",
    dial: "+44",
    phone: "",
    language: "Hindi",
    service: "",
    city: "",
    provider: "",
    requestId: randomUUID(),
    consent: true,
    consentVersion: "enquiry-v1",
    website: "",
  }
  const post = (fields: object) =>
    request.post("/api/enquiries", { data: { ...body, ...fields }, headers: { origin: baseURL! } })
  for (const invalid of [
    { consent: false },
    { arrival: "2000-02-03" },
    { website: "spam" },
    { provider: "missing" },
    { channel: "Phone" },
    { externalField: 12 },
  ]) {
    expect((await post(invalid)).status()).toBe(422)
  }
  const [first, second] = await Promise.all([post({}), post({})])
  expect([first.status(), second.status()].sort()).toEqual([200, 201])
  expect(await first.json()).toEqual(await second.json())
  expect((await post({ name: "Changed" })).status()).toBe(409)
})
test("profile requires evidence, publishes and deactivates, editor saves public copy", async ({
  page,
}) => {
  await provision("editor", "admin")(page)
  await page.getByText("Providers").click()
  await page.getByText("Add provider").click()
  await page.getByRole("combobox", { name: "Directory", exact: true }).selectOption("hospitals")
  await page.getByLabel("Name", { exact: true }).fill("Draft Test Hospital")
  await page.getByLabel("Languages").fill("Hindi")
  await page.getByLabel("Qualifications or facilities").fill("Example facilities")
  await page.getByLabel("Biography or facility description").fill("A draft entry only.")
  await page.getByLabel("Dentistry").check()
  await page.getByText("Save profile").click()
  await expect(page.getByText("Changes saved.")).toBeVisible()
  await page.getByText("Add provider").click()
  await page.getByLabel("Name", { exact: true }).fill("Test Clinician")
  await page.getByLabel("Languages").fill("Hindi")
  await page.getByLabel("Qualifications or facilities").fill("Example")
  await page
    .getByRole("combobox", { name: "Link to a listed hospital" })
    .selectOption({ label: "Draft Test Hospital · Ahmedabad" })
  await page.getByLabel("Biography or facility description").fill("A test entry only.")
  await page.getByLabel("Dentistry").check()
  await page.getByLabel("Status").selectOption("published")
  await page.getByText("Save profile").click()
  await expect(page.getByRole("main").getByRole("alert")).toContainText("draft")
  await page.getByLabel("Registration or facility ID").fill("TEST")
  await page.getByLabel("Public verification source").fill("https://example.com/")
  await page.getByLabel("Checked on").fill("2025-01-01")
  await page.getByLabel("Check valid through").fill("2099-01-01")
  await page.getByLabel("Status").selectOption("published")
  await page.getByLabel("I reviewed").check()
  await page.getByText("Save profile").click()
  await expect(page.getByText("Changes saved.")).toBeVisible()
  await page.goto("/doctors?verified=on")
  await expect(page.getByText("Test Clinician")).toBeVisible()
  await expect(page.getByText(/Draft Test Hospital/)).toHaveCount(0)
  await page.goto("/admin?tab=providers")
  await page.getByText(/Test Clinician/).click()
  await page.getByLabel("Status").selectOption("inactive")
  await page.getByText("Save profile").click()
  await expect(page.getByText("Changes saved.")).toBeVisible()
  await page.goto("/doctors?verified=on")
  await expect(page.getByText("No matching doctors")).toBeVisible()
  await page.goto("/admin?tab=content")
  await page.getByText(/About CareRoots/).click()
  await page.getByLabel("Body").fill("Edited content for the test run.")
  await page.getByText("Save page").click()
  await expect(page.getByText("Changes saved.")).toBeVisible()
  await page.goto("/about")
  await expect(page.getByText("Edited content for the test run.")).toBeVisible()
})
test("public routes fit mobile, tablet and desktop without errors", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  for (const url of [
    "/",
    "/plan",
    "/doctors",
    "/hospitals",
    "/specialties",
    "/how-it-works",
    "/pricing",
    "/contact",
    "/blog",
    "/compare-costs",
    "/faqs",
    "/privacy",
    "/admin",
  ]) {
    expect((await page.goto(url))?.status()).toBe(200)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 830 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url + " at " + width).toBe(
        width,
      )
    }
  }
  expect(errors).toEqual([])
})
test("production excludes fixtures and closes real intake by default", async ({ page, request }) => {
  const host = "http://127.0.0.1:3102"
  await page.goto(host + "/doctors")
  await expect(page.getByText("No matching doctors")).toBeVisible()
  await page.goto(host + "/plan")
  await expect(page.getByText("Enquiries are closed")).toBeVisible()
  const response = await request.post(host + "/api/enquiries", { data: {}, headers: { origin: host } })
  expect([403, 503]).toContain(response.status())
})
