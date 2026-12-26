import Link from 'next/link'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type Common = { label: string; children: ReactNode; className?: string }

/**
 * A 40 px header button without a filled circle: hover shows an accent dot under the
 * icon and a paper tooltip that names it. The label is also its accessible name.
 */
export default function IconButton(
  props:
    | (Common & { href: string } & Omit<ComponentPropsWithoutRef<'a'>, 'children'>)
    | (Common & { href?: undefined } & Omit<ComponentPropsWithoutRef<'button'>, 'children'>),
) {
  const { label, children, className, ...rest } = props
  const cls = ['icon-btn', className].filter(Boolean).join(' ')
  if (rest.href !== undefined) {
    const { href, ...a } = rest as { href: string } & ComponentPropsWithoutRef<'a'>
    return (
      <Link href={href} className={cls} aria-label={label} data-tip={label} {...a}>
        {children}
      </Link>
    )
  }
  const { type, ...b } = rest as ComponentPropsWithoutRef<'button'>
  return (
    <button type={type ?? 'button'} className={cls} aria-label={label} data-tip={label} {...b}>
      {children}
    </button>
  )
}
