import { ImageResponse } from 'next/og'
import { getDictionary, isLocale, locales } from '@/i18n'
import { person } from '@/content/cv'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Atelier Khimich'

export const generateStaticParams = () => locales.map(lang => ({ lang }))

/** Per-language Open Graph card (PLAN phase 8): Atelier palette, no purple, no custom domain. */
export default async function OgImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const locale = isLocale(lang) ? lang : 'en'
  const t = await getDictionary(locale)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '68px 76px',
          background: '#0E0E10',
          color: '#EDE6D8',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 22, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#B86A47', fontFamily: 'sans-serif' }}>
          <span>ATELIER KHIMICH</span>
          <span>{locale.toUpperCase()}</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 84, lineHeight: 0.96, letterSpacing: '-0.03em' }}>
            {person.name}
          </div>
          <div style={{ fontSize: 32, lineHeight: 1.35, color: 'rgba(237,230,216,0.78)', maxWidth: 920, fontFamily: 'sans-serif' }}>
            {t.ui.metaDesc}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px dashed #B86A47', paddingTop: 24, fontSize: 20, color: 'rgba(237,230,216,0.6)', fontFamily: 'sans-serif' }}>
          <span>{t.cvdoc.role}</span>
          <span>{person.place}</span>
        </div>
      </div>
    ),
    { ...size },
  )
}
