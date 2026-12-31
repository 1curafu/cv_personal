'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import type { ProjectSlug } from '@/content/cv'
import { htmlLang, localeNames, locales, type Dict, type Locale } from '@/i18n'

type Labels = Dict['pj']['media']
type Slide = { file: string; label: string; video?: boolean }

function gallery(m: Labels): Record<ProjectSlug, Slide[]> {
  return {
    parity: [
      { file: 'parity', label: m.demo, video: true },
      { file: 'parity-visual', label: 'Visual' },
      { file: 'parity-engineer', label: 'Engineer' },
      { file: 'parity-motion', label: 'Motion' },
    ],
    'agent-island': [
      { file: 'agent-command', label: m.command },
      { file: 'agent-diff', label: m.diff },
    ],
    'fitcheck-model': [
      { file: 'fit-net', label: m.net },
      { file: 'fit-map', label: m.map },
      { file: 'fit-taste', label: m.taste },
      { file: 'fit-neuron', label: m.neuron },
    ],
    'zurich-invite': [{ file: 'zurich-invite', label: 'Zurich Invite', video: true }],
    'after-effects-video': [
      { file: 'after-effects-video', label: 'Nocturne', video: true },
      { file: 'ae-silk', label: m.silk },
      { file: 'ae-spring', label: m.mechanism },
      { file: 'ae-flight', label: m.flight },
    ],
  }
}

export default function ProjectMedia({ slug, lang, labels, title, plate }: {
  slug: ProjectSlug
  lang: Locale
  labels: Dict['pj']
  title: string
  plate: string
}) {
  const m = labels.media
  const slides = gallery(m)[slug]
  const [index, setIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const lightbox = useRef<HTMLDialogElement>(null)
  const slide = slides[index]
  const poster = `/work/${slide.file}.webp`
  const caption = slide.label === title ? title : `${title} · ${slide.label}`
  return (
    <figure className="pj-art" aria-label={title}>
      {slide.video ? (
        <video key={slide.file} data-flip-art="" className="pj-img" controls playsInline preload="none"
          aria-label={slug === 'zurich-invite' ? labels.video : caption}
          poster={poster} src={`/work/${slide.file}.mp4`}>
          {slug === 'zurich-invite' && locales.map(l => (
            <track key={l} kind="captions" src={`/work/zurich-invite-${htmlLang(l)}.vtt`}
              srcLang={htmlLang(l)} label={localeNames[l]} default={lang === l && l !== 'ru'} />
          ))}
          <a href={`/work/${slide.file}.mp4`}>{caption}</a>
        </video>
      ) : (
        <button type="button" data-flip-art="" className="pj-img pj-shot" aria-label={`${m.expand} · ${caption}`}
          onClick={() => lightbox.current?.showModal()}>
          <Image src={poster} unoptimized alt={caption} fill loading="eager" />
          <span aria-hidden="true">⤢</span>
        </button>
      )}
      {slides.length > 1 && (
        <div className="pj-strip" role="group" aria-label={m.gallery}
          onKeyDown={e => {
            if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
            e.preventDefault()
            e.stopPropagation()
            const next = (index + (e.key === 'ArrowLeft' ? -1 : 1) + slides.length) % slides.length
            setIndex(next)
            e.currentTarget.querySelectorAll('button')[next].focus()
          }}>
          {slides.map((item, i) => (
            <button key={item.file} type="button" aria-pressed={index === i} aria-label={item.label}
              onClick={() => setIndex(i)}>
              <Image src={`/work/${item.file}.webp`} alt="" unoptimized fill />
              {item.video && <span aria-hidden="true">▶</span>}
            </button>
          ))}
        </div>
      )}
      <figcaption aria-live="polite">{plate} · {caption}</figcaption>
      {!slide.video && (
        <dialog className="pj-lightbox" ref={lightbox} onClose={() => setZoomed(false)} aria-label={caption} onClick={e => {
          if (e.target === e.currentTarget) lightbox.current?.close()
        }}>
          <button type="button" className="pj-dismiss" aria-label={m.close} onClick={() => lightbox.current?.close()}>×</button>
          <button type="button" className="pj-zoom" aria-label={m.expand} aria-pressed={zoomed}
            onClick={e => {
              const box = lightbox.current!
              const rect = e.currentTarget.getBoundingClientRect()
              const x = e.detail ? (e.clientX - rect.left) / rect.width : 0.5
              const y = e.detail ? (e.clientY - rect.top) / rect.height : 0.5
              setZoomed(!zoomed)
              requestAnimationFrame(() => {
                box.scrollTo(x * box.scrollWidth - box.clientWidth / 2, y * box.scrollHeight - box.clientHeight / 2)
              })
            }}>
            <Image src={poster} alt={caption} width={1920} height={1080} unoptimized />
          </button>
        </dialog>
      )}
    </figure>
  )
}
