'use client'

import { useEffect } from 'react'
import type { Locale } from '@/i18n/locales'

type WeatherPayload = {
  temp: number
  icon: string
  cond: Record<Locale, string>
  live: boolean
}

const WX_KEY = 'atelier-wx-v1'
const CITY: Record<Locale, string> = {
  en: 'Rapperswil-Jona',
  de: 'Rapperswil-Jona',
  ru: 'Рапперсвиль-Йона',
  ua: 'Рапперсвіль-Йона',
}

function applyWeather(data: WeatherPayload, lang: Locale) {
  if (!data.live) return
  const cond = data.cond[lang] || data.cond.en
  const coverLine = `${CITY[lang]} · ${data.temp}° · ${cond}`
  document.querySelectorAll<HTMLElement>('[data-wx-cover]').forEach(el => {
    const dot = el.querySelector('i')
    if (dot) {
      el.textContent = ''
      el.append(dot, coverLine)
    } else {
      el.textContent = coverLine
    }
  })
}

/**
 * Quietly hydrates the magazine cover with live Rapperswil-Jona weather
 * from `/api/weather` (cached 30 min). Static copy renders immediately on SSR and offline.
 */
export default function LiveWeather({ lang }: { lang: Locale }) {
  useEffect(() => {
    let dead = false
    try {
      const raw = sessionStorage.getItem(WX_KEY)
      if (raw) {
        const cached = JSON.parse(raw) as { at: number; data: WeatherPayload }
        if (cached.data && Date.now() - cached.at < 1_800_000) {
          applyWeather(cached.data, lang)
          return
        }
      }
    } catch {}

    fetch('/api/weather')
      .then(r => (r.ok ? (r.json() as Promise<WeatherPayload>) : null))
      .then(data => {
        if (dead || !data) return
        try {
          sessionStorage.setItem(WX_KEY, JSON.stringify({ at: Date.now(), data }))
        } catch {}
        applyWeather(data, lang)
      })
      .catch(() => {})
    return () => {
      dead = true
    }
  }, [lang])

  return null
}
