import type { MetadataRoute } from 'next'
import { projects } from '@/content/cv'
import { locales } from '@/i18n'

const base = () => {
  const url = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://cv-website-next.vercel.app')
  return url.replace(/\/$/, '')
}

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = base()
  const now = new Date()
  const entries: MetadataRoute.Sitemap = []
  for (const lang of locales) {
    entries.push(
      { url: `${origin}/${lang}`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
      { url: `${origin}/${lang}/simple`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
      { url: `${origin}/${lang}/cv`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    )
    for (const p of projects) {
      entries.push({ url: `${origin}/${lang}/work/${p.slug}`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 })
    }
  }
  return entries
}
