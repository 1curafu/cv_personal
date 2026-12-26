import { NextResponse, type NextRequest } from 'next/server'
import { isLocale, LANG_COOKIE, negotiateLocale } from '@/i18n/locales'

/** Sends a visitor without a language in the URL to their language: `/` → `/de`, `/uk` → `/ua`. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const parts = pathname.split('/')
  const seg = parts[1]
  if (isLocale(seg)) return

  // Normalize ISO `uk` → `ua` and uppercase locale segments (`/EN` → `/en`).
  const lower = seg?.toLowerCase()
  const normalized = lower === 'uk' ? 'ua' : lower
  if (isLocale(normalized)) {
    const url = request.nextUrl.clone()
    parts[1] = normalized
    url.pathname = parts.join('/') || `/${normalized}`
    return NextResponse.redirect(url)
  }

  const lang = negotiateLocale(request.headers.get('accept-language'), request.cookies.get(LANG_COOKIE)?.value)
  const url = request.nextUrl.clone()
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`
  const res = NextResponse.redirect(url)
  res.headers.set('Vary', 'Accept-Language, Cookie')
  return res
}

export const config = {
  // Pages only: no API routes, Vercel internals, build files or files with an extension (images, sounds, PDFs).
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
