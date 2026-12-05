'use client'

import { useToast } from '@/components/ui/Toast'

/** The email as a mailto link, with a "Copy" action that leaves a paper slip. */
export default function CopyEmail({ email, copy, copied }: { email: string; copy: string; copied: string }) {
  const toast = useToast()
  return (
    <a
      href={`mailto:${email}`}
      onClick={e => {
        if (!navigator.clipboard) return
        e.preventDefault()
        navigator.clipboard.writeText(email).then(
          () => toast(copied),
          () => (location.href = `mailto:${email}`),
        )
      }}
      data-cur="open"
    >
      <span>{email}</span>
      <span>{copy}</span>
    </a>
  )
}
