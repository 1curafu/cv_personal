import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = { title: 'Not found · Atelier Khimich' }

/** Any URL that matches no page. Plain on purpose: it has no language yet. */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-bg px-6 text-center text-ink">
        <main>
          <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(40px,6vw,80px)', fontWeight: 500, lineHeight: 1 }}>
            Not on this desk.
          </h1>
          <p className="mt-8">
            <Link className="thread" href="/">
              <span>Back to the atelier</span>
              <span className="arrow" aria-hidden="true">→</span>
            </Link>
          </p>
        </main>
      </body>
    </html>
  )
}
