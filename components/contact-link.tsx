"use client"

import { useRef, useState, type ReactNode } from "react"
import { ContactModal } from "@/components/contact-modal"

export function ContactLink({
  className,
  children = "Contact",
}: {
  className?: string
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      <ContactModal
        isOpen={open}
        onClose={() => {
          setOpen(false)
          // Browsers differ on where focus goes when a dialog closes; send it back to the button that opened it.
          triggerRef.current?.focus()
        }}
      />
    </>
  )
}
