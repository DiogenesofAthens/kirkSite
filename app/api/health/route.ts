import { connection } from "next/server"

/**
 * Read by the nightly monitor (scripts/check-demos.mjs). Reports whether the contact form
 * can send, without sending anything. Like re-open.us's and Prince of Mulberry's /api/health.
 */
export async function GET() {
  // Answer per request, not from a build-time snapshot, so a key removed later shows up here.
  await connection()
  return Response.json(
    { status: "ok", contact: { configured: Boolean(process.env.RESEND_API_KEY) } },
    { headers: { "Cache-Control": "no-store" } },
  )
}
