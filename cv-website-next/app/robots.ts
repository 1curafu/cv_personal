import type { MetadataRoute } from 'next'

const origin = () =>
  (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://cv-personal-hazel.vercel.app')
  ).replace(/\/$/, '')

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/en/kit', '/de/kit', '/ru/kit', '/ua/kit', '/api/'],
    },
    sitemap: `${origin()}/sitemap.xml`,
  }
}
