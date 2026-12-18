import { NextResponse } from 'next/server'
import type { Locale } from '@/i18n/locales'

type WeatherPayload = {
  temp: number
  icon: string
  cond: Record<Locale, string>
  live: boolean
}

function describe(code: number): { icon: string; cond: Record<Locale, string> } {
  if (code === 0) return { icon: '☀', cond: { en: 'clear sky', de: 'klarer Himmel', ru: 'ясно', ua: 'ясно' } }
  if (code <= 3) return { icon: '⛅', cond: { en: 'partly cloudy', de: 'leicht bewölkt', ru: 'переменная облачность', ua: 'мінлива хмарність' } }
  if (code === 45 || code === 48) return { icon: '🌫', cond: { en: 'misty', de: 'neblig', ru: 'туман', ua: 'туман' } }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
    return { icon: '☂', cond: { en: 'rain', de: 'Regen', ru: 'дождь', ua: 'дощ' } }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { icon: '❄', cond: { en: 'snow', de: 'Schnee', ru: 'снег', ua: 'сніг' } }
  if (code >= 95) return { icon: '⚡', cond: { en: 'thunderstorm', de: 'Gewitter', ru: 'гроза', ua: 'гроза' } }
  return { icon: '☁', cond: { en: 'cloudy', de: 'bewölkt', ru: 'облачно', ua: 'хмарно' } }
}

const FALLBACK: WeatherPayload = {
  temp: 14,
  ...describe(2),
  live: false,
}

/** Live Rapperswil-Jona weather from Open-Meteo (free, no key), cached for 30 minutes. */
export async function GET() {
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=47.2266&longitude=8.8184&current=temperature_2m,weather_code&timezone=Europe%2FZurich',
      { next: { revalidate: 1800 }, signal: AbortSignal.timeout(4000) },
    )
    if (!res.ok) return NextResponse.json(FALLBACK)
    const data = (await res.json()) as { current?: { temperature_2m?: number; weather_code?: number } }
    const temp = data.current?.temperature_2m
    const code = data.current?.weather_code
    if (typeof temp !== 'number' || typeof code !== 'number') return NextResponse.json(FALLBACK)
    return NextResponse.json(
      { temp: Math.round(temp), ...describe(code), live: true } satisfies WeatherPayload,
      { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=1800' } },
    )
  } catch {
    return NextResponse.json(FALLBACK)
  }
}
