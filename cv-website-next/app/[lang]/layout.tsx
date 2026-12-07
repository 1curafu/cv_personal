import type { Metadata } from 'next'
import { Cormorant_Garamond, Manrope } from 'next/font/google'
import { notFound } from 'next/navigation'
import { ThemeProvider } from 'next-themes'
import NeedleCursor from '@/components/cursor/NeedleCursor'
import { ToastProvider } from '@/components/ui/Toast'
import { getDictionary, htmlLang, isLocale, locales } from '@/i18n'
import '../globals.css'

const cormorant = Cormorant_Garamond({
  subsets: ['latin', 'cyrillic'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
})

const manrope = Manrope({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-manrope',
  display: 'swap',
})

/** Only the four languages exist; anything else is a 404. */
export const dynamicParams = false
export const generateStaticParams = () => locales.map(lang => ({ lang }))

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const t = await getDictionary(lang)
  const origin = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://cv-website-next.vercel.app')
  return {
    metadataBase: new URL(origin),
    title: { default: t.ui.metaTitle, template: `%s · ${t.ui.metaTitle}` },
    description: t.ui.metaDesc,
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(locales.map(l => [htmlLang(l), `/${l}`])),
    },
  }
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  return (
    <html lang={htmlLang(lang)} suppressHydrationWarning className={`${cormorant.variable} ${manrope.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.hash==='#desk'){document.documentElement.dataset.keepScroll='1'}else{var s=JSON.parse(sessionStorage.getItem('atelier-keep-y')||'');if(s&&s.to===location.pathname&&s.y>0&&Date.now()-s.at<15000)document.documentElement.dataset.keepScroll='1'}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} themes={['dark', 'light']}>
          <ToastProvider>
            <a href={`/${lang}/simple`} className="skip thread">
              {t.ui.skip}
            </a>
            {children}
            <NeedleCursor labels={t.mag.cur} />
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
