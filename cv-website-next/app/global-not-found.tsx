import type { Metadata } from 'next'
import NotFoundView from '@/components/site/NotFoundView'
import './globals.css'

export const metadata: Metadata = { title: 'Not found · Atelier Khimich' }

/** Any unmatched URL renders an atelier-styled, locale-aware 404 page. */
export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-bg text-ink">
        <NotFoundView />
      </body>
    </html>
  )
}
