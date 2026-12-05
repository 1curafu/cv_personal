import { NextResponse, type NextRequest } from 'next/server'
import { isLocale, LANG_COOKIE, negotiateLocale } from '@/i18n/locales'

/** Sends a visitor without a language in the URL to their language: `/` → `/de`. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (isLocale(pathname.split('/')[1])) return
  const lang = negotiateLocale(request.headers.get('accept-language'), request.cookies.get(LANG_COOKIE)?.value)
  const url = request.nextUrl.clone()
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  // Pages only: no API routes, build files or files with an extension (images, sounds, PDFs).
  matcher: ['/((?!api|_next|.*\\..*).*)'],
}
