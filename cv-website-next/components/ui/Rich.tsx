import { Fragment, type ReactNode } from 'react'

/**
 * Renders dictionary text that marks accents with <em> or <i> (the only tags the
 * dictionaries use). Everything else stays plain text, so nothing is injected as HTML.
 */
export function rich(text: string): ReactNode {
  const parts = text.split(/(<em>.*?<\/em>|<i>.*?<\/i>)/g)
  return parts.map((p, i) => {
    const m = /^<(em|i)>(.*)<\/\1>$/.exec(p)
    if (!m) return <Fragment key={i}>{p}</Fragment>
    return m[1] === 'em' ? <em key={i}>{m[2]}</em> : <i key={i}>{m[2]}</i>
  })
}

/** Plain text of dictionary text, for aria-labels and titles. */
export const plain = (text: string) => text.replace(/<\/?(em|i)>/g, '')

export default function Rich({ text }: { text: string }) {
  return <>{rich(text)}</>
}
