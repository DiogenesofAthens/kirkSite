"use server"

import { headers } from "next/headers"
import { Resend } from "resend"

const LIMITS = { name: 100, email: 200, company: 120, message: 5000, source: 60 }
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/
const FAILURE =
  "Something went wrong sending your message. Please try again or use the contact details on my LinkedIn."

// Best-effort flood guard. Fluid compute reuses instances, so this catches a script
// hammering the form; it is not a hard limit across instances.
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 3
const recent = new Map<string, number[]>()

function rateLimited(ip: string) {
  const now = Date.now()
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(ip, hits)
    return true
  }
  hits.push(now)
  recent.set(ip, hits)
  if (recent.size > 5000) recent.clear()
  return false
}

function field(formData: FormData, key: keyof typeof LIMITS) {
  const value = formData.get(key)
  return typeof value === "string" ? value.trim() : ""
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}

export async function submitContactForm(formData: FormData) {
  // Honeypot: a field people can't see or reach. Bots that fill every input land here.
  // Answer as if it worked so they don't learn to skip it.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { success: true, message: "Thank you for your message! Kirk will get back to you within 24 hours." }
  }

  const name = field(formData, "name")
  const email = field(formData, "email")
  const company = field(formData, "company")
  const message = field(formData, "message")
  const source = field(formData, "source").replace(/[^\w .-]/g, "") || "Website Contact Form"

  if (!name || name.length > LIMITS.name) {
    return { success: false, message: "Please enter your name (up to 100 characters)." }
  }
  if (!EMAIL_RE.test(email) || email.length > LIMITS.email) {
    return { success: false, message: "Please enter a valid email address." }
  }
  if (company.length > LIMITS.company) {
    return { success: false, message: "Please shorten the company name (up to 120 characters)." }
  }
  if (!message || message.length > LIMITS.message) {
    return { success: false, message: "Please enter a message (up to 5,000 characters)." }
  }

  const h = await headers()
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  if (rateLimited(ip)) {
    return { success: false, message: "You've sent a few messages already. Please try again in a few minutes." }
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error("Contact form: RESEND_API_KEY is not set")
    return { success: false, message: FAILURE }
  }

  const submitted = new Date().toISOString()
  const safe = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    company: escapeHtml(company || "Not provided"),
    source: escapeHtml(source.slice(0, LIMITS.source)),
    message: escapeHtml(message),
  }

  try {
    // Resend returns { data, error } instead of throwing on API errors.
    const { data, error } = await new Resend(apiKey).emails.send({
      // kirkwessman.com is verified in Resend (records on send., rsend. and resend._domainkey at NameSilo).
      // Gmail stars these and files them under Primary (filter on this from address).
      from: "Kirk Wessman Site <contact@kirkwessman.com>",
      to: "kwessman@gmail.com",
      replyTo: email,
      subject: `New contact form message from ${name.replace(/[\r\n]+/g, " ").slice(0, 80)}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Company: ${company || "Not provided"}`,
        `Source: ${source}`,
        `Submitted: ${submitted}`,
        "",
        message,
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">New Contact Form Submission</h2>
          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${safe.name}</p>
            <p><strong>Email:</strong> ${safe.email}</p>
            <p><strong>Company:</strong> ${safe.company}</p>
            <p><strong>Source:</strong> ${safe.source}</p>
            <p><strong>Submitted:</strong> ${submitted}</p>
          </div>
          <div style="background: #f1f5f9; padding: 20px; border-radius: 8px;">
            <p style="white-space: pre-wrap; line-height: 1.6;">${safe.message}</p>
          </div>
          <p style="color: #1e40af; font-size: 14px;">Reply directly to this email to respond to ${safe.name}.</p>
        </div>
      `,
    })

    if (error) {
      console.error("Resend API error:", error)
      return { success: false, message: FAILURE }
    }

    console.log("Contact email sent:", data?.id)
    return {
      success: true,
      message: "Thank you for your message! Kirk will get back to you within 24 hours.",
    }
  } catch (error) {
    console.error("Error sending email:", error)
    return { success: false, message: FAILURE }
  }
}
