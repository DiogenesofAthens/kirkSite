#!/usr/bin/env node
/**
 * Portfolio health monitor.
 *
 * Checks what a visitor actually depends on, not just status codes: every page in
 * kirkwessman.com's sitemap, the share image, each project's live URL (with a
 * content check), ResourXe's real query, StatTrack's data and how recent it is, the fareTrader snapshot,
 * PortKey's evals, and whether the site's contact form and the two signup forms are configured.
 * Emails an alert when anything fails and exits 1 so the GitHub Actions run goes red.
 *
 * Alert transport, first available wins:
 *   1. Resend: RESEND_API_KEY (+ optional ALERT_TO, default kwessman@gmail.com)
 *   2. SMTP:   SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / ALERT_TO (needs nodemailer)
 * If a check fails and no transport is configured, the run fails with an explicit error.
 *
 * FORCE_FAILURE=1 adds a synthetic failure, to prove the alert email arrives.
 *
 * Run manually:  node scripts/check-demos.mjs
 * Runs nightly via .github/workflows/demo-monitor.yml
 */

import { checkResourXeConfig } from "./resourxe-config.mjs"
import { checkStatTrackFreshness } from "./stattrack-freshness.mjs"

const TIMEOUT_MS = 20_000
const SITE = "https://kirkwessman.com"

// Live URLs. `expect` must appear in the response body, so a 200 that renders an error page still fails.
const PAGES = [
  { name: "StatTrack", url: "https://stattrack-sandy.vercel.app/", expect: "StatTrack" },
  { name: "fareTrader", url: "https://fare-trader.vercel.app/", expect: "fareTrader" },
  { name: "ResourXe", url: "https://resourxe.vercel.app/", expect: "ResourXe" },
  { name: "Save the State", url: "https://save-the-state.vercel.app/", expect: "<div id=\"root\">" },
  { name: "PortKey", url: "https://portkey-one.vercel.app/", expect: "PortKey" },
  { name: "PortKey evals", url: "https://portkey-one.vercel.app/evals", expect: "gate" },
  { name: "PortKey demo gate", url: "https://portkey-one.vercel.app/demo?provider=openai", expect: "access code" },
  { name: "re-open.us", url: "https://www.reopen.us/", expect: "<html" },
  { name: "Prince of Mulberry", url: "https://www.princeofmulberry.com/", expect: "Prince of Mulberry" },
]

// JSON endpoints. `check` gets the parsed body and returns an error string, or null when healthy.
const JSON_CHECKS = [
  {
    name: "kirkwessman.com contact form configured",
    url: `${SITE}/api/health`,
    check: (b) => (b?.contact?.configured === true ? null : "RESEND_API_KEY is not set on the kirk-site project"),
  },
  {
    name: "Save the State API",
    url: "https://save-the-state.vercel.app/api/health",
    check: (b) => (b?.status === "ok" ? null : `status is ${JSON.stringify(b?.status)}`),
  },
  {
    name: "ResourXe config",
    url: "https://resourxe.vercel.app/api/health",
    check: checkResourXeConfig,
  },
  {
    name: "ResourXe live query",
    url: "https://resourxe.vercel.app/api/query",
    method: "POST",
    body: { providers: ["vast"], limit: 1 },
    timeout: 90_000,
    check: (b) => (Array.isArray(b?.results) && b.results.length > 0 ? null : "query returned no results"),
  },
  {
    name: "StatTrack data",
    url: "https://stattrack-sandy.vercel.app/data/scoring-leaders.json",
    check: (b) => ((Array.isArray(b) ? b.length : Object.keys(b ?? {}).length) > 0 ? null : "data file is empty"),
  },
  {
    name: "StatTrack data freshness",
    url: "https://stattrack-sandy.vercel.app/data/meta.json",
    check: (b) => checkStatTrackFreshness(b),
  },
  {
    name: "re-open.us signup configured",
    url: "https://www.reopen.us/api/health",
    check: (b) => (b?.subscribe?.configured === true ? null : "RESEND_API_KEY is not set on the reopen project"),
  },
  {
    name: "Prince of Mulberry signup configured",
    url: "https://www.princeofmulberry.com/api/health",
    check: (b) => (b?.subscribe?.configured === true ? null : "the Resend key is not set on the pmp project"),
  },
]

// Signup endpoints that remain: POSTing an invalid email must return 400.
// Proves the route exists and validates without sending any email.
const SIGNUP_ENDPOINTS = [
  { name: "re-open.us subscribe API", url: "https://www.reopen.us/api/subscribe" },
  { name: "Prince of Mulberry subscribe API", url: "https://www.princeofmulberry.com/api/subscribe" },
]

const SNAPSHOT_URL = "https://fare-trader.vercel.app/data.json"
const SNAPSHOT_MAX_AGE_H = 26 // GitHub runs the scan roughly every 11h; >26h means two missed runs
const MAX_TRIGGER_RATE = 0.9 // a scan where ~everything is a bargain is a broken scan

async function fetchWithTimeout(url, options = {}, timeout = TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: "follow" })
  } finally {
    clearTimeout(timer)
  }
}

const reasonOf = (err, timeout = TIMEOUT_MS) =>
  err.name === "AbortError" ? `Timed out after ${timeout / 1000}s` : err.message

async function checkPage({ name, url, expect }) {
  try {
    const res = await fetchWithTimeout(url)
    if (!res.ok) return { name, url, ok: false, reason: `HTTP ${res.status} ${res.statusText}` }
    if (expect && !(await res.text()).includes(expect)) {
      return { name, url, ok: false, reason: `Page loaded but doesn't contain "${expect}"` }
    }
    return { name, url, ok: true }
  } catch (err) {
    return { name, url, ok: false, reason: reasonOf(err) }
  }
}

async function checkJson({ name, url, method = "GET", body, timeout = TIMEOUT_MS, check }) {
  try {
    const res = await fetchWithTimeout(
      url,
      body ? { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { method },
      timeout,
    )
    const text = await res.text()
    if (!res.ok) return { name, url, ok: false, reason: `HTTP ${res.status}: ${text.slice(0, 160)}` }
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      return { name, url, ok: false, reason: "Response is not JSON" }
    }
    const problem = check(parsed)
    return problem ? { name, url, ok: false, reason: problem } : { name, url, ok: true }
  } catch (err) {
    return { name, url, ok: false, reason: reasonOf(err, timeout) }
  }
}

async function checkSignupEndpoint({ name, url }) {
  try {
    const res = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "not-an-email" }),
    })
    if (res.status !== 400) {
      return { name, url, ok: false, reason: `Expected 400 for invalid email, got HTTP ${res.status}` }
    }
    return { name, url, ok: true }
  } catch (err) {
    return { name, url, ok: false, reason: reasonOf(err) }
  }
}

/** Every page in kirkwessman.com's sitemap, plus the home page content and the share image. */
async function checkSite() {
  const results = []
  results.push(await checkPage({ name: "kirkwessman.com", url: SITE, expect: "Kirk Wessman" }))
  try {
    const res = await fetchWithTimeout(`${SITE}/opengraph-image`)
    const type = res.headers.get("content-type") || ""
    results.push(
      res.ok && type.startsWith("image/")
        ? { name: "kirkwessman.com share image", url: res.url, ok: true }
        : { name: "kirkwessman.com share image", url: res.url, ok: false, reason: `HTTP ${res.status} ${type}` },
    )
  } catch (err) {
    results.push({ name: "kirkwessman.com share image", url: `${SITE}/opengraph-image`, ok: false, reason: reasonOf(err) })
  }
  try {
    const res = await fetchWithTimeout(`${SITE}/sitemap.xml`)
    if (!res.ok) throw new Error(`sitemap HTTP ${res.status}`)
    const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    if (locs.length === 0) throw new Error("sitemap lists no pages")
    const pages = await Promise.all(locs.map((url) => checkPage({ name: `kirkwessman.com ${new URL(url).pathname}`, url })))
    const bad = pages.filter((p) => !p.ok)
    if (bad.length) results.push(...bad)
    else results.push({ name: `kirkwessman.com sitemap (${locs.length} pages)`, url: `${SITE}/sitemap.xml`, ok: true })
  } catch (err) {
    results.push({ name: "kirkwessman.com sitemap", url: `${SITE}/sitemap.xml`, ok: false, reason: reasonOf(err) })
  }
  return results
}

async function checkFareSnapshot() {
  const name = "fareTrader scan snapshot"
  const url = SNAPSHOT_URL
  try {
    const res = await fetchWithTimeout(url)
    if (!res.ok) return { name, url, ok: false, reason: `HTTP ${res.status}` }
    const snap = await res.json()

    const ageH = (Date.now() - new Date(snap.generated_at).getTime()) / 3_600_000
    if (!Number.isFinite(ageH) || ageH > SNAPSHOT_MAX_AGE_H) {
      return { name, url, ok: false, reason: `Snapshot is stale (${ageH.toFixed(1)}h old, max ${SNAPSHOT_MAX_AGE_H}h). Is the fare-scan workflow running?` }
    }

    const lastScan = (snap.scan_log || []).find((s) => s.dates_checked > 0)
    if (lastScan) {
      const rate = lastScan.trigger_count / lastScan.dates_checked
      if (rate > MAX_TRIGGER_RATE) {
        return { name, url, ok: false, reason: `Implausible scan data: ${(rate * 100).toFixed(0)}% of dates triggered. The scraper is likely recording wrong-cabin prices.` }
      }
    }
    return { name, url, ok: true }
  } catch (err) {
    return { name, url, ok: false, reason: reasonOf(err) }
  }
}

function buildAlertBody(failures) {
  const lines = failures.map((f) => `• ${f.name}: ${f.reason}\n  ${f.url}`).join("\n\n")
  return {
    subject: `[kirkwessman.com] ${failures.length} health check${failures.length > 1 ? "s" : ""} failing`,
    text: `The following health check${failures.length > 1 ? "s are" : " is"} failing:\n\n${lines}\n\nChecked at ${new Date().toISOString()}`,
  }
}

const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])

async function sendViaResend(failures) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return false

  const to = process.env.ALERT_TO || "kwessman@gmail.com"
  const { subject, text } = buildAlertBody(failures)
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Demo Monitor <onboarding@resend.dev>",
      to,
      subject,
      text,
      html: `<pre style="font-family:monospace;white-space:pre-wrap;">${escapeHtml(text)}</pre>`,
    }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
  console.log(`Alert sent via Resend to ${to}`)
  return true
}

async function sendViaSmtp(failures) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, ALERT_TO } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !ALERT_TO) return false

  const { default: nodemailer } = await import("nodemailer")
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })

  const { subject, text } = buildAlertBody(failures)
  await transporter.sendMail({ from: SMTP_USER, to: ALERT_TO, subject, text })
  console.log(`Alert sent via SMTP to ${ALERT_TO}`)
  return true
}

async function sendAlert(failures) {
  if (await sendViaResend(failures)) return
  if (await sendViaSmtp(failures)) return
  throw new Error("No alert transport configured (set the RESEND_API_KEY secret or SMTP_* env vars). Failures were NOT emailed.")
}

async function main() {
  console.log(`[${new Date().toISOString()}] Running health checks...`)
  const results = (
    await Promise.all([
      checkSite(),
      ...PAGES.map(checkPage),
      ...JSON_CHECKS.map(checkJson),
      ...SIGNUP_ENDPOINTS.map(checkSignupEndpoint),
      checkFareSnapshot(),
    ])
  ).flat()

  if (process.env.FORCE_FAILURE === "1") {
    results.push({ name: "Forced test failure", url: "(workflow_dispatch)", ok: false, reason: "Requested with FORCE_FAILURE=1 to test that alert emails arrive." })
  }

  for (const r of results) {
    console.log(`  ${r.ok ? "✓" : "✗"} ${r.name}${r.ok ? "" : ` — ${r.reason}`}`)
  }

  const failures = results.filter((r) => !r.ok)
  if (failures.length > 0) {
    console.log(`\n${failures.length} failure(s) of ${results.length} checks. Sending alert...`)
    try {
      await sendAlert(failures)
    } catch (err) {
      console.error(`::error::${err.message}`)
    }
    process.exit(1)
  }
  if (!process.env.RESEND_API_KEY && !process.env.SMTP_HOST && process.env.GITHUB_ACTIONS) {
    console.log("::warning::No alert transport configured. A future failure would not be emailed.")
  }
  console.log(`\nAll ${results.length} checks healthy.`)
}

main().catch((err) => {
  console.error("Monitor crashed:", err)
  process.exit(1)
})
