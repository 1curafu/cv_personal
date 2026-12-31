import type { MetadataRoute } from 'next'
import { projects } from '@/content/cv'
import { htmlLang, locales } from '@/i18n'

const base = () => {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://cv-personal-hazel.vercel.app')
  return url.replace(/\/$/, '')
}

const alts = (origin: string, suffix: string) => ({
  languages: {
    ...Object.fromEntries(locales.map(l => [htmlLang(l), `${origin}/${l}${suffix}`])),
    'x-default': `${origin}/en${suffix}`,
  },
})

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = base()
  const now = new Date()
  const entries: MetadataRoute.Sitemap = []
  for (const lang of locales) {
    entries.push(
      { url: `${origin}/${lang}`, lastModified: now, changeFrequency: 'monthly', priority: 1, alternates: alts(origin, '') },
      { url: `${origin}/${lang}/simple`, lastModified: now, changeFrequency: 'monthly', priority: 0.9, alternates: alts(origin, '/simple') },
      { url: `${origin}/${lang}/cv`, lastModified: now, changeFrequency: 'monthly', priority: 0.8, alternates: alts(origin, '/cv') },
    )
    for (const p of projects) {
      entries.push({
        url: `${origin}/${lang}/work/${p.slug}`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: 0.7,
        alternates: alts(origin, `/work/${p.slug}`),
      })
    }
  }
  return entries
}
