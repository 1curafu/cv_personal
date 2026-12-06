import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/en/kit', '/de/kit', '/ru/kit', '/ua/kit', '/api/'],
    },
  }
}
