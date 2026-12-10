import Link from 'next/link'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

/** `↗` leaves the site, `→` stays inside, `←` goes back, `↓` downloads, `↵` submits, `↺` replays, `✉` emails, `⧉` copies. */
export type ThreadDir = 'external' | 'internal' | 'back' | 'download' | 'submit' | 'replay' | 'mail' | 'copy'

const ARROW: Record<ThreadDir, string> = {
  external: '↗',
  internal: '→',
  back: '←',
  download: '↓',
  submit: '↵',
  replay: '↺',
  mail: '✉',
  copy: '⧉',
}

type Common = {
  children: ReactNode
  dir?: ThreadDir
  /** The one main action of a section: Cormorant italic and a thicker thread. */
  feature?: boolean
  className?: string
}

type AsLink = Common & { href: string } & Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'children' | 'className'>
type AsButton = Common & { href?: undefined } & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className'>

/**
 * The site's only button style (SPEC 2.1): a label with a stitched thread under it that
 * closes into a solid line on hover. Renders a Next link, an outside link or a button.
 */
export default function ThreadLink(props: AsLink | AsButton) {
  const { children, feature, className, ...rest } = props
  const dir: ThreadDir =
    props.dir ?? (props.href ? (/^(https?:|mailto:)/.test(props.href) ? 'external' : 'internal') : 'submit')
  const cls = ['thread', feature && 'feature', className].filter(Boolean).join(' ')
  const inner = (
    <>
      <span>{children}</span>
      <span className="arrow" aria-hidden="true">
        {ARROW[dir]}
      </span>
    </>
  )

  if (rest.href !== undefined) {
    const { href, dir: _d, ...a } = rest as AsLink
    void _d
    if (dir === 'external' || dir === 'mail') {
      return (
        <a
          href={href}
          className={cls}
          data-dir={dir}
          {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          {...a}
        >
          {inner}
        </a>
      )
    }
    if (dir === 'download') {
      return (
        <a href={href} className={cls} data-dir={dir} download {...a}>
          {inner}
        </a>
      )
    }
    return (
      <Link href={href} className={cls} data-dir={dir} {...a}>
        {inner}
      </Link>
    )
  }

  const { dir: _d, type, ...b } = rest as AsButton
  void _d
  return (
    <button type={type ?? 'button'} className={cls} data-dir={dir} {...b}>
      {inner}
    </button>
  )
}
