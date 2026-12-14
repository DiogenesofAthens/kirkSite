"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react"
import { X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { submitContactForm } from "@/app/actions/contact"

interface ContactModalProps {
  isOpen: boolean
  onClose: () => void
  source?: string
}

const pick = () => Math.floor(Math.random() * 10) + 1

/** The fields a visitor types into; a backdrop click leaves the dialog open while any of them has text. */
const FIELDS = ["name", "email", "company", "message", "captcha"]

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const labelClass = "mb-2 block text-xs text-muted-foreground"

/**
 * A native modal <dialog>: showModal() makes the page behind it inert and closes it on Escape.
 * Every close goes through dialog.close(), so the dialog's close event is the one place that tells the parent.
 */
export function ContactModal({ isOpen, onClose, source = "Contact Modal" }: ContactModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [sum, setSum] = useState<{ a: number; b: number } | null>(null)
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) {
      setSum({ a: pick(), b: pick() })
      dialog.showModal()
      nameRef.current?.focus()
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  function handleClose() {
    setSum(null)
    setStatus("idle")
    setMessage("")
    onClose()
  }

  // The panel fills the dialog box, so a click whose target is the dialog itself landed on the backdrop.
  function handleClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target !== e.currentTarget) return
    const form = formRef.current
    const hasText = FIELDS.some((name) => {
      const field = form?.elements.namedItem(name)
      return (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && field.value !== ""
    })
    if (!hasText) e.currentTarget.close()
  }

  // Keep Tab and Shift+Tab cycling inside the dialog.
  function handleKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab") return
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(TABBABLE))
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  async function handleSubmit(form: HTMLFormElement) {
    const formData = new FormData(form)
    if (!sum || Number.parseInt(String(formData.get("captcha")), 10) !== sum.a + sum.b) {
      setStatus("error")
      setMessage("That sum isn't right. Try again.")
      return
    }
    formData.append("source", source)
    setStatus("sending")
    const result = await submitContactForm(formData).catch(() => ({
      success: false,
      message: "Something went wrong sending your message. Please try again.",
    }))
    // Closing unmounts the form. A reopened dialog owns a different draft.
    if (formRef.current !== form) return
    setStatus(result.success ? "sent" : "error")
    setMessage(result.message)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="contact-title"
      onClose={handleClose}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-md border border-border bg-background p-0 text-left text-foreground backdrop:bg-black/40"
    >
      {isOpen && (
        <div className="p-7">
          <div className="mb-6 flex items-center justify-between">
            <h2 id="contact-title" className="text-lg font-medium text-foreground">
              Contact
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div role="status">
            {status === "sent" && <p className="text-base leading-relaxed text-body">{message}</p>}
          </div>

          {status !== "sent" && (
            <form
              ref={formRef}
              // onSubmit, not action: React resets a form after its action runs, which would
              // wipe what the visitor typed when the captcha is wrong or the send fails.
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmit(e.currentTarget)
              }}
              className="space-y-4"
            >
              {/* Honeypot: hidden from people and screen readers; bots that fill every field get filtered on the server. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="contact-website">Website</label>
                <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="contact-name" className={labelClass}>
                  Name
                </label>
                <Input
                  ref={nameRef}
                  id="contact-name"
                  name="name"
                  placeholder="Name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  className="rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className={labelClass}>
                  Email
                </label>
                <Input
                  id="contact-email"
                  name="email"
                  type="email"
                  placeholder="Email"
                  autoComplete="email"
                  required
                  maxLength={200}
                  className="rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-company" className={labelClass}>
                  Company
                </label>
                <Input
                  id="contact-company"
                  name="company"
                  placeholder="Company (optional)"
                  autoComplete="organization"
                  maxLength={120}
                  className="rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="contact-message" className={labelClass}>
                  Message
                </label>
                <Textarea
                  id="contact-message"
                  name="message"
                  placeholder="Message"
                  required
                  maxLength={5000}
                  rows={4}
                  className="rounded-sm"
                />
              </div>
              <div>
                {/* Empty until the numbers are picked, so it never shows "0 + 0"; min-h keeps its line reserved. */}
                <label htmlFor="contact-captcha" className={`${labelClass} min-h-4`}>
                  {sum && `What is ${sum.a} + ${sum.b}?`}
                </label>
                <Input
                  id="contact-captcha"
                  name="captcha"
                  type="number"
                  inputMode="numeric"
                  placeholder="Answer"
                  autoComplete="off"
                  required
                  className="rounded-sm"
                />
              </div>
              {status === "error" && (
                <p role="alert" className="text-sm text-destructive">
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={status === "sending"}
                className="w-full rounded-sm bg-foreground py-3 text-sm text-background transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                {status === "sending" ? "Sending…" : "Send"}
              </button>
            </form>
          )}
        </div>
      )}
    </dialog>
  )
}
